const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../pos-category-icons.js'),'utf8');
test('unknown and inherited category names use trusted generic SVG and plain-text label',()=>{
 const c=vm.createContext({document:{createTextNode:value=>({text:value})}});vm.runInContext(source,c);
 for(const name of ['constructor','__proto__','toString','<img src=x onerror=alert(1)>','หมวดใหม่']){
  c.name=name;c.button={classList:{contains:()=>false},setAttribute(){},appendChild(n){this.label=n.text;}};
  vm.runInContext('setCategoryLabel(button,name)',c);
  assert.equal(c.button.innerHTML,vm.runInContext("POS_CATEGORY_ICONS['food-all']",c));assert.equal(c.button.label,' '+name);
 }
});
