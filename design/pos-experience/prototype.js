/* Fictional, memory-only interaction model. Never import into the live POS. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const categories = [
    ['all','ทั้งหมด','food-all'], ['sandwich','Sandwiches','food-sandwiches'],
    ['salad','Salad Box','food-salad-box'], ['noodles','Noodles','food-noodles'],
    ['drinks','Drinks','food-drinks'], ['signature','Signature','food-signature'],
    ['iced','Classic Iced','food-classic-iced'], ['toast','ปังปิ้ง','food-toast'],
    ['snacks','ของว่าง','food-snacks'], ['break','ชุดจัดเบรก','food-break-set']
  ];
  const products = [
    {id:'demo-latte',cat:'iced',name:'Iced Latte',thai:'ลาเต้เย็น',price:75,featured:true,modifiers:true},
    {id:'demo-sandwich',cat:'sandwich',name:'Chicken Sandwich',thai:'แซนด์วิชไก่ย่าง',price:95,featured:true},
    {id:'demo-matcha',cat:'signature',name:'Matcha Cloud',thai:'มัทฉะคลาวด์',price:110,modifiers:true},
    {id:'demo-salad',cat:'salad',name:'Garden Salad',thai:'สลัดผักรวม',price:120},
    {id:'demo-americano',cat:'iced',name:'Iced Americano',thai:'อเมริกาโนเย็น',price:65},
    {id:'demo-toast',cat:'toast',name:'Butter & Honey Toast',thai:'ปังปิ้งเนยน้ำผึ้ง',price:55},
    {id:'demo-noodles',cat:'noodles',name:'Sesame Noodles',thai:'บะหมี่ซอสงา',price:89},
    {id:'demo-lemon',cat:'drinks',name:'Lemon Soda',thai:'เลมอนโซดา',price:60},
    {id:'demo-cookie',cat:'snacks',name:'Chocolate Cookie',thai:'คุกกี้ช็อกโกแลต',price:45},
    {id:'demo-break',cat:'break',name:'Morning Break Set',thai:'ชุดจัดเบรกยามเช้า',price:150},
    {id:'demo-berry',cat:'drinks',name:'Berry Sparkling',thai:'เบอร์รีสปาร์กลิง',price:85,unavailable:true},
    {id:'demo-long',cat:'sandwich',name:'Roasted Mushroom & Cheese Sandwich',thai:'แซนด์วิชเห็ดย่างและชีส สูตรโฮมเมด',price:105}
  ];
  let category = 'all', cart = [], discount = {type:'amt',value:0,reason:''};
  let pendingProduct = null, phase = 'idle', timer;
  const money = amount => new Intl.NumberFormat('th-TH',{style:'currency',currency:'THB'}).format(amount);
  const escape = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
  const locked = () => ['submitting','pending','success'].includes(phase);
  const totals = () => {
    const sub = cart.reduce((sum,line) => sum + line.unit * line.qty, 0);
    const disc = discount.type === 'pct' ? Math.round(sub * discount.value / 100) : Math.min(discount.value,sub);
    return {sub,disc,grand:Math.max(0,sub-disc),count:cart.reduce((sum,line) => sum+line.qty,0)};
  };
  function announce(message) {
    clearTimeout(timer); $('announcement').textContent = message;
    timer = setTimeout(() => { $('announcement').textContent = ''; }, 3500);
  }
  function openDialog(id) { $(id).showModal(); }
  // Keep Tab within the modal, including browsers that otherwise focus their chrome.
  document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('keydown', event => {
    if(event.key !== 'Tab') return;
    const controls=[...dialog.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]')].filter(el=>el.getClientRects().length);
    const first=controls[0], last=controls.at(-1);
    if(!first) { event.preventDefault(); return; }
    if(event.shiftKey && (document.activeElement===first || !controls.includes(document.activeElement))) { event.preventDefault(); last.focus(); }
    else if(!event.shiftKey && (document.activeElement===last || !controls.includes(document.activeElement))) { event.preventDefault(); first.focus(); }
  }));
  document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => {
    if (button.closest('dialog').id === 'checkout-dialog' && phase === 'submitting') return;
    button.closest('dialog').close();
  }));
  $('categories').innerHTML = categories.map(([id,label,symbol]) => `<button data-category="${id}" aria-pressed="${id === category}">${icon(symbol)}${label}</button>`).join('');
  $('categories').addEventListener('click', event => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    category = button.dataset.category;
    document.querySelectorAll('[data-category]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    renderProducts();
  });
  function renderProducts() {
    const state = $('catalog-state').value;
    const query = $('search').value.trim().toLocaleLowerCase();
    $('clear-search').hidden = !query;
    $('products').setAttribute('aria-busy',String(state === 'loading'));
    if (state !== 'ready') {
      const copy = {loading:['กำลังโหลดเมนู','โปรดรอสักครู่'],error:['โหลดเมนูไม่สำเร็จ','ลองโหลดรายการอีกครั้ง'],empty:['ยังไม่มีสินค้า','เมื่อมีสินค้า รายการจะแสดงที่นี่']}[state];
      $('results').textContent = copy[0];
      $('products').innerHTML = `<div class="empty">${icon('food-all')}<strong>${copy[0]}</strong><p>${copy[1]}</p>${state === 'error' ? '<button id="retry-menu" class="secondary">ลองใหม่</button>' : ''}</div>`;
      return;
    }
    const filtered = products.filter(p => (category === 'all' || p.cat === category) && `${p.name} ${p.thai} ${p.price}`.toLocaleLowerCase().includes(query));
    $('results').textContent = `${filtered.length} เมนู`;
    $('products').innerHTML = filtered.length ? filtered.map(p => {
      const symbol = categories.find(c => c[0] === p.cat)[2];
      return `<button class="product" data-product="${p.id}" ${p.unavailable || locked() ? 'disabled' : ''} aria-label="${escape(p.name)} ${escape(p.thai)} ${money(p.price)} ${p.unavailable ? 'หมดชั่วคราว (จำลอง)' : p.modifiers ? 'เลือกตัวเลือก' : 'เพิ่มลงตะกร้า'}"><span class="product-art">${icon(symbol)}${p.featured ? '<span class="product-badge">ร้านแนะนำ</span>' : ''}</span><span class="product-copy"><span class="product-name">${escape(p.name)}</span><span class="product-sub">${escape(p.thai)}</span><span class="product-sub">${p.modifiers ? 'เลือกความหวาน / นม' : 'ภาพประกอบตัวอย่าง'}</span><span class="product-bottom"><span>${money(p.price)}</span><span class="product-add" aria-hidden="true">${p.unavailable ? 'หมด' : '+'}</span></span></span></button>`;
    }).join('') : `<div class="empty">${icon('food-all')}<strong>ไม่พบเมนูที่ค้นหา</strong><p>ลองเปลี่ยนคำค้นหรือเลือกหมวดทั้งหมด</p><button id="reset-filter">ล้างตัวกรอง</button></div>`;
  }
  $('search').addEventListener('input', renderProducts);
  $('clear-search').addEventListener('click', () => { $('search').value=''; renderProducts(); $('search').focus(); });
  $('catalog-state').addEventListener('change',renderProducts);
  $('products').addEventListener('click',event => {
    if (event.target.closest('#retry-menu')) { $('catalog-state').value='ready'; renderProducts(); $('search').focus(); return; }
    if (event.target.closest('#reset-filter')) { $('search').value=''; document.querySelector('[data-category=all]').click(); $('search').focus(); return; }
    const button = event.target.closest('[data-product]');
    if (!button || locked()) return;
    const product = products.find(p => p.id === button.dataset.product);
    if (!product || product.unavailable) return;
    if (product.modifiers) {
      pendingProduct = product; $('modifier-form').reset(); $('modifier-name').textContent=product.name;
      openDialog('modifier-dialog');
    } else addLine(product);
  });
  function addLine(product, options='', extra=0, optionIds='') {
    const key = product.id + ':' + optionIds;
    const existing = cart.find(line => line.key === key);
    if (existing) existing.qty++; else cart.push({key,product,options,unit:product.price+extra,qty:1});
    renderCart(); announce(`เพิ่ม ${product.name}${options ? ' · '+options : ''} แล้ว`);
  }
  $('modifier-form').addEventListener('submit',event => {
    event.preventDefault(); if (locked() || !pendingProduct) return;
    const data = new FormData(event.target), sweetness=data.get('sweetness'), milk=data.get('milk');
    const names={normal:'หวานปกติ',less:'หวานน้อย',none:'ไม่หวาน'};
    addLine(pendingProduct,`${names[sweetness]} · ${milk === 'oat' ? 'นมโอ๊ต (+฿20)' : 'นมปกติ'}`,milk === 'oat' ? 20 : 0,`${sweetness}:${milk}`);
    $('modifier-dialog').close(); pendingProduct=null;
  });
  function renderCart() {
    const t = totals();
    $('cart-count').textContent=t.count;
    $('cart-lines').innerHTML=cart.length ? cart.map(line => `<article class="cart-line"><div class="line-top"><strong>${escape(line.product.name)}</strong><b>${money(line.unit*line.qty)}</b></div><p class="line-options">${escape(line.options || line.product.thai)} · ${money(line.unit)} / ชิ้น</p><div class="line-actions"><button data-key="${line.key}" data-delta="-1" aria-label="ลดจำนวน ${escape(line.product.name)} ${escape(line.options)}" ${locked() ? 'disabled' : ''}>−</button><output aria-label="จำนวน">${line.qty}</output><button data-key="${line.key}" data-delta="1" aria-label="เพิ่มจำนวน ${escape(line.product.name)} ${escape(line.options)}" ${locked() ? 'disabled' : ''}>+</button><button class="remove" data-key="${line.key}" data-remove aria-label="ลบ ${escape(line.product.name)} ${escape(line.options)}" ${locked() ? 'disabled' : ''}>ลบ</button></div></article>`).join('') : `<div class="empty">${icon('orders')}<strong>พร้อมรับออเดอร์แรก</strong><p>แตะสินค้าเพื่อเพิ่มรายการขาย</p></div>`;
    $('subtotal').textContent=money(t.sub); $('discount-total').textContent='−'+money(t.disc);
    $('discount-label').textContent=discount.value ? `(${discount.type === 'pct' ? discount.value+'%' : 'บาท'})` : '';
    $('grand-total').textContent=money(t.grand);
    $('clear-cart').disabled=!cart.length || locked();
    $('discount-open').disabled=!cart.length || locked(); $('order-note').disabled=locked();
    $('checkout-open').disabled=!cart.length || phase === 'submitting' || phase === 'success';
    $('checkout-open').textContent=phase === 'pending' ? 'ตรวจผลบิลค้าง →' : `ไปชำระเงิน ${money(t.grand)} →`;
    $('mobile-cart').querySelector('span').textContent=`${t.count} ชิ้น · ${money(t.grand)}`;
  }
  $('cart-lines').addEventListener('click',event => {
    const button=event.target.closest('[data-key]'); if (!button || locked()) return;
    const index=cart.findIndex(line => line.key === button.dataset.key); if(index < 0) return;
    const line=cart[index];
    line.qty=button.hasAttribute('data-remove') ? 0 : line.qty+Number(button.dataset.delta);
    if(line.qty<=0) cart.splice(index,1);
    renderCart();
    const replacement=[...$('cart-lines').querySelectorAll('button')].find(b=>b.dataset.key === button.dataset.key && b.dataset.delta === button.dataset.delta);
    (replacement || $('cart-lines').querySelector('button') || $('search')).focus();
    announce(`${line.product.name} · ${line.qty > 0 ? line.qty+' ชิ้น' : 'ลบออกจากบิลแล้ว'}`);
  });
  function resetOrder() { clearTimeout(timer); $('announcement').textContent=''; cart=[]; discount={type:'amt',value:0,reason:''}; phase='idle'; $('order-note').value=''; renderCart(); renderProducts(); }
  $('clear-cart').addEventListener('click',()=>openDialog('clear-dialog'));
  $('confirm-clear').addEventListener('click',()=>{ if(locked())return; resetOrder(); $('clear-dialog').close(); $('search').focus(); announce('ล้างบิลตัวอย่างแล้ว'); });
  $('discount-open').addEventListener('click',()=>{
    $('discount-type').value=discount.type; $('discount-value').value=discount.value; $('discount-reason').value=discount.reason;
    openDialog('discount-dialog');
  });
  $('discount-form').addEventListener('submit',event=>{
    event.preventDefault(); if(locked())return;
    const value=Number($('discount-value').value); if(!Number.isFinite(value) || value<0)return;
    discount={type:$('discount-type').value,value,reason:$('discount-reason').value.trim()};
    renderCart(); $('discount-dialog').close(); announce('อัปเดตส่วนลดตัวอย่างแล้ว');
  });
  const method=()=>document.querySelector('input[name=payment]:checked').value;
  function updateCash() {
    const cash=method()==='cash', received=Number($('cash-received').value), t=totals();
    const valid=!cash || ($('cash-received').value!=='' && Number.isFinite(received) && received>=t.grand && received>=0);
    $('cash-fields').hidden=!cash; $('noncash-note').hidden=cash;
    $('cash-change').textContent=money(Math.max(0,(Number.isFinite(received) ? received : 0)-t.grand));
    $('cash-error').textContent=cash && !valid ? 'กรอกยอดรับเงินให้ครบก่อนยืนยัน' : '';
    $('cash-received').setAttribute('aria-invalid',String(cash && !valid));
    $('submit-payment').disabled=!valid || locked();
  }
  function updatePaymentUI() {
    $('payment-controls').hidden=['pending','success'].includes(phase);
    $('payment-controls').querySelectorAll('input,button').forEach(el=>el.disabled=phase==='submitting');
    $('checkout-dialog').querySelector('[data-close]').disabled=phase==='submitting';
    $('submit-payment').hidden=['pending','success'].includes(phase);
    $('submit-payment').textContent=phase==='submitting' ? 'กำลังยืนยัน…' : phase==='failure' ? 'ลองชำระจำลองอีกครั้ง' : 'ยืนยันการชำระจำลอง';
    $('recover-payment').hidden=phase!=='pending'; $('new-order').hidden=phase!=='success';
    $('payment-status').dataset.state=phase;
    updateCash(); renderCart(); renderProducts();
  }
  $('checkout-open').addEventListener('click',()=>{
    if(!cart.length)return;
    const t=totals();
    $('checkout-review').innerHTML=cart.map(line=>`<div class="review-line"><span>${escape(line.product.name)} × ${line.qty}${line.options ? '<br>'+escape(line.options) : ''}</span><b>${money(line.unit*line.qty)}</b></div>`).join('') + `<div class="review-line"><span>ส่วนลด${discount.reason ? ' · '+escape(discount.reason) : ''}</span><b>−${money(t.disc)}</b></div>`;
    $('checkout-note').textContent=$('order-note').value ? 'หมายเหตุ: '+$('order-note').value : '';
    $('checkout-total').textContent=money(t.grand);
    if(phase!=='pending') { phase='idle'; $('cash-received').value=''; document.querySelector('input[name=payment][value=cash]').checked=true; $('payment-status').textContent=''; }
    updatePaymentUI(); openDialog('checkout-dialog');
  });
  document.querySelectorAll('input[name=payment]').forEach(el=>el.addEventListener('change',updateCash));
  $('cash-received').addEventListener('input',updateCash);
  $('exact-cash').addEventListener('click',()=>{ $('cash-received').value=totals().grand.toFixed(2); updateCash(); });
  document.querySelectorAll('[data-cash]').forEach(el=>el.addEventListener('click',()=>{ $('cash-received').value=el.dataset.cash; updateCash(); }));
  function completeDemo() {
    phase='success'; $('payment-status').textContent=`ชำระจำลองสำเร็จ · ${totals().count} ชิ้น · ${money(totals().grand)}${method()==='cash' ? ' · เงินทอน '+$('cash-change').textContent : ''} — ไม่ได้บันทึกยอดขายจริง`;
    updatePaymentUI(); $('new-order').focus();
  }
  $('submit-payment').addEventListener('click',()=>{
    updateCash(); if($('submit-payment').disabled)return;
    const outcome=$('checkout-outcome').value;
    phase='submitting'; $('payment-status').textContent='กำลังยืนยันผลการชำระจำลอง…'; updatePaymentUI(); $('payment-status').focus();
    setTimeout(()=>{
      if(outcome==='success') { completeDemo(); return; }
      phase=outcome;
      $('payment-status').textContent=phase==='pending' ? 'ยังยืนยันผลบิลไม่ได้ ห้ามรับเงินหรือบันทึกซ้ำ ตรวจผลบิลเดิมก่อนเริ่มบิลใหม่ (จำลอง)' : 'ยังไม่ได้บันทึกบิล รายการยังอยู่ครบ ตรวจข้อมูลแล้วลองใหม่ (จำลอง)';
      updatePaymentUI(); (phase==='pending' ? $('recover-payment') : $('payment-status')).focus();
    },650);
  });
  $('recover-payment').addEventListener('click',()=>{
    if(phase!=='pending')return;
    phase='submitting'; $('payment-status').textContent='กำลังตรวจผลบิลจำลองเดิม ไม่สร้างรายการใหม่…'; updatePaymentUI(); $('payment-status').focus();
    setTimeout(completeDemo,650);
  });
  $('checkout-dialog').addEventListener('cancel',event=>{ if(phase==='submitting')event.preventDefault(); });
  $('checkout-dialog').addEventListener('close',()=>{ if(phase==='success'){resetOrder(); $('search').focus();} });
  $('new-order').addEventListener('click',()=>{ $('checkout-dialog').close(); });
  $('mobile-cart').addEventListener('click',()=>{ $('cart-panel').focus(); });
  renderProducts(); renderCart();
})();
