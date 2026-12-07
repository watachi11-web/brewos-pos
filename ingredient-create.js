/* Create catalogue entries only; quantities and costs belong to receive_purchase. */
let ingredientCreateBusy = false;
const INGREDIENT_PENDING_KEY = 'brewos.ingredient.pending.v1';
function ingredientNameKey(value) { return String(value || '').normalize('NFKC').trim().toLocaleLowerCase(); }
async function saveNewIngredient() {
  if (!navigator.locks) {
    document.getElementById('ingredientStatus').textContent = 'กรุณาใช้เบราว์เซอร์รุ่นปัจจุบันเพื่อป้องกันการบันทึกซ้ำ';
    return;
  }
  return navigator.locks.request('brewos-ingredient-create', {ifAvailable:true}, async lock => {
    if (lock) return saveNewIngredientLocked();
    document.getElementById('ingredientStatus').textContent = 'อีกหน้าต่างกำลังเพิ่มวัตถุดิบ กรุณารอ';
  });
}
async function saveNewIngredientLocked() {
  if (ingredientCreateBusy) return;
  const el = id => document.getElementById(id);
  const status = el('ingredientStatus');
  ingredientCreateBusy = true;
  el('createIngredientBtn').disabled = true;
  let sent = false;
  try {
    if (localStorage.getItem(INGREDIENT_PENDING_KEY)) throw Error('มีรายการที่ยังไม่ยืนยันผล กรุณาตรวจรายการวัตถุดิบก่อน ห้ามเพิ่มซ้ำ');
    const name = el('newIngredientName').value.trim();
    const rawMin = el('newIngredientMin').value.trim();
    const min = Number(rawMin);
    if (!name || !rawMin || !Number.isFinite(min) || min < 0) throw Error('กรุณาระบุชื่อและจำนวนแจ้งเตือนตั้งแต่ 0 ขึ้นไป');
    status.textContent = 'กำลังตรวจชื่อซ้ำ…';
    const rows = await get('get_ingredients');
    if (!Array.isArray(rows)) throw Error('อ่านรายการวัตถุดิบไม่สำเร็จ');
    if (rows.some(i => [i.name, i.name_th].some(n => ingredientNameKey(n) === ingredientNameKey(name)))) throw Error('มีชื่อนี้แล้ว กรุณาเลือกวัตถุดิบเดิมในหน้ารับสินค้าเข้า');
    const payload = {name, name_th:name, unit:el('newIngredientUnit').value, category:el('newIngredientCategory').value, min_stock:min, current_stock:0, unit_cost:0, brand_id:'SHARED'};
    localStorage.setItem(INGREDIENT_PENDING_KEY, JSON.stringify(payload));
    sent = true;
    status.textContent = 'กำลังบันทึก กรุณารอ…';
    const result = await post('create_ingredient', payload);
    if (result?.success !== true || !result.ingredient_id) throw Error('ยังยืนยันผลบันทึกไม่ได้');
    localStorage.removeItem(INGREDIENT_PENDING_KEY);
    el('ingredientForm').reset();
    status.textContent = 'เพิ่มแล้ว '+result.ingredient_id+' · เลือกวัตถุดิบนี้ในแท็บรับสินค้าเข้าเพื่อลงใบเสร็จ';
    await reloadAll();
  } catch (e) {
    status.textContent = e.message + (sent ? ' — อย่ากดเพิ่มซ้ำ ให้ตรวจรายการก่อน หากพบรายการแล้วติดต่อผู้ดูแลเพื่อยืนยันสถานะ' : '');
  } finally {
    ingredientCreateBusy = false;
    el('createIngredientBtn').disabled = false;
  }
}
