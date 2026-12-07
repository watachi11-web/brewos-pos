const {test}=require('node:test');
const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../ingredient-create.js'),'utf8');
function setup({rows=[],fail=false,name='นม',min='0'}={}){
 const els={},storage=new Map(),calls=[];
 for(const [id,value] of Object.entries({newIngredientName:name,newIngredientMin:min,newIngredientUnit:'ml',newIngredientCategory:'other',ingredientStatus:'',createIngredientBtn:'',ingredientForm:''}))els[id]={value,reset(){}};
 const c=vm.createContext({document:{getElementById:id=>els[id]},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},get:async()=>rows,post:async(a,p)=>{calls.push({a,p});if(fail)throw Error('timeout');return {success:true,ingredient_id:'ING-100'};},reloadAll:async()=>{}});
 vm.runInContext(source,c);return {run:()=>vm.runInContext('saveNewIngredientLocked()',c),calls,storage,els};
}
test('create entry never adds stock or expense and clears pending after confirmation',async()=>{const s=setup();await s.run();assert.equal(s.calls.length,1);assert.equal(s.calls[0].a,'create_ingredient');assert.equal(s.calls[0].p.current_stock,0);assert.equal(s.calls[0].p.unit_cost,0);assert.equal(s.storage.size,0);});
test('duplicate names and invalid minimum never write',async()=>{for(const opts of [{rows:[{name:'นม'}]},{name:' '},{min:'-1'},{min:''},{min:'Infinity'}]){const s=setup(opts);await s.run();assert.equal(s.calls.length,0);}});
test('lost response preserves pending and repeat submit cannot create duplicate',async()=>{const s=setup({fail:true});await s.run();await s.run();assert.equal(s.calls.length,1);assert.equal(s.storage.size,1);});
