import{readFileSync}from'node:fs';import{afterEach,expect,test,vi}from'vitest';import{nutrition,NutritionError}from'../app/nutrition/api';import{kcal,macro,fiber}from'../app/nutrition/format';import{validDate,shiftDay,stripDays,todayIn}from'../app/nutrition/date';
const quick={id:'q',name:'Entrada libre',source:'manual_quick',quantity:null,unit:null,kcal:122.1,protein:12.87,carbs:3,fat:2,fiber:null};
const day={date:'2026-12-01',readonly:false,meals:[{meal_id:'m',name:'Desayuno',entries:[quick]}],totals:{kcal:122.1,protein:12.87,carbs:3,fat:2,fiber:null,fiber_partial:false},target:null,remaining:null};
afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();});
test('nutrition_day_calls_the_contract_and_accepts_quick_entries',async()=>{const fetcher=vi.fn().mockImplementation(()=>Promise.resolve(new Response(JSON.stringify(day))));vi.stubGlobal('fetch',fetcher);expect((await nutrition.day()).meals[0].entries[0].quantity).toBeNull();await nutrition.day('2026-12-01');expect(fetcher.mock.calls.map(call=>call[0])).toEqual(['/api/nutrition/day','/api/nutrition/day?date=2026-12-01']);expect(fetcher.mock.calls[0][1]).toMatchObject({credentials:'same-origin',cache:'no-store'});});
test('nutrition_day_rejects_failures_and_bad_shapes',async()=>{const fetcher=vi.fn();vi.stubGlobal('fetch',fetcher);fetcher.mockRejectedValueOnce(new Error('offline'));await expect(nutrition.day()).rejects.toMatchObject({code:'network_error'});fetcher.mockResolvedValueOnce(new Response(JSON.stringify({error:{code:'expired'}}),{status:401}));await expect(nutrition.day()).rejects.toMatchObject({status:401,code:'expired'});for(const malformed of [{...day,readonly:'no'},{...day,meals:[{...day.meals[0],entries:[{...quick,quantity:null,unit:'g'}]}]},{...day,totals:{...day.totals,fiber_partial:'no'}}]){fetcher.mockResolvedValueOnce(new Response(JSON.stringify(malformed)));await expect(nutrition.day()).rejects.toBeInstanceOf(NutritionError);}});
test('nutrition_values_round_only_for_display_and_dates_are_real',()=>{expect(kcal(122.1)).toBe('122');expect(macro(12.87)).toBe('12,9');expect(fiber(null)).toBeNull();expect(validDate('2026-02-30')).toBe(false);expect(validDate('2026-12-01')).toBe(true);expect(shiftDay('2026-12-01',-1)).toBe('2026-11-30');expect(stripDays('2026-12-08','2026-12-01')).toContain('2026-12-01');expect(todayIn('Europe/Madrid',new Date('2026-12-07T23:30:00Z'))).toBe('2026-12-08');});
test('mutations_send_the_csrf_token_and_map_error_codes_and_fields',async()=>{
 Object.defineProperty(document,'cookie',{configurable:true,value:'fitos_csrf=token%20value'});
 const food={id:'f',name:'Avena',basis:'g',kcal:370,protein:13,carbs:60,fat:7,fiber:null,serving_size:null,source:'manual'};
 const fetcher=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(food),{status:201})).mockResolvedValueOnce(new Response(null,{status:204})).mockResolvedValueOnce(new Response(JSON.stringify({error:{code:'invalid_food',fields:['name','kcal']}}),{status:422})).mockResolvedValueOnce(new Response(JSON.stringify({code:'invalid_food',fields:['fat']}),{status:422})).mockResolvedValueOnce(new Response(JSON.stringify({error:{code:'label_has_entries'}}),{status:409})).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(new Response(JSON.stringify({id:'bad'}),{status:201}));vi.stubGlobal('fetch',fetcher);
 await nutrition.createFood({name:'Avena',basis:'g',kcal:370,protein:13,carbs:60,fat:7});await nutrition.deleteMeal('m');
 expect(fetcher.mock.calls[0][0]).toBe('/api/nutrition/foods');expect(fetcher.mock.calls[0][1]).toMatchObject({method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-CSRF-Token':'token value'}});expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({name:'Avena',basis:'g',kcal:370,protein:13,carbs:60,fat:7});expect(fetcher.mock.calls[1][0]).toBe('/api/nutrition/meals/m');expect(fetcher.mock.calls[1][1].method).toBe('DELETE');
 await expect(nutrition.createFood({name:'',basis:'g',kcal:-1,protein:1,carbs:1,fat:1})).rejects.toMatchObject({code:'invalid_food',status:422,fields:['name','kcal']});await expect(nutrition.createFood({name:'A',basis:'g',kcal:1,protein:1,carbs:1,fat:1})).rejects.toMatchObject({fields:['fat']});await expect(nutrition.deleteMeal('m')).rejects.toMatchObject({code:'label_has_entries',status:409});await expect(nutrition.deleteEntry('e')).rejects.toMatchObject({code:'network_error'});await expect(nutrition.createEntry({date:'2026-12-01',meal_id:'m',food_id:'f',quantity:50,unit:'g'})).rejects.toMatchObject({code:'unexpected_error'});
});
test('the_target_routes_and_the_day_target_follow_the_contract',async()=>{
 Object.defineProperty(document,'cookie',{configurable:true,value:'fitos_csrf=token%20value'});
 expect(readFileSync('contracts.lock','utf8')).toContain('4fa861d6146c2bf0a74ab11de914810007ccd8c4');
 const target={id:'t',kcal:2400,protein:160,carbs:240,fat:80,fiber:30,source:'self',effective_from:'2026-12-09',effective_to:null,coherence_warning:false},remaining={kcal:720,protein:40,carbs:70,fat:33,fiber:null};
 const fetcher=vi.fn()
  .mockResolvedValueOnce(new Response(JSON.stringify({target})))
  .mockResolvedValueOnce(new Response(JSON.stringify({target})))
  .mockResolvedValueOnce(new Response(JSON.stringify([target])))
  .mockResolvedValueOnce(new Response(JSON.stringify({error:{code:'invalid_target',fields:['kcal']}}),{status:422}))
  .mockRejectedValueOnce(new Error('offline'))
  .mockResolvedValueOnce(new Response(JSON.stringify({target:{id:'bad'}})))
  .mockResolvedValueOnce(new Response(JSON.stringify([{id:'bad'}])))
  .mockResolvedValueOnce(new Response(JSON.stringify({...day,target,remaining})))
  .mockResolvedValueOnce(new Response(JSON.stringify({date:day.date,readonly:false,meals:[],totals:null})))
  .mockResolvedValueOnce(new Response(JSON.stringify({...day,target,remaining:'bad'})));
 vi.stubGlobal('fetch',fetcher);
 expect((await nutrition.target()).target?.kcal).toBe(2400);
 expect((await nutrition.setTarget({kcal:2400,protein:160,carbs:240,fat:80})).target?.fiber).toBe(30);
 expect((await nutrition.targets())[0].kcal).toBe(2400);
 expect(fetcher.mock.calls.map(call=>call[0])).toEqual(['/api/nutrition/target','/api/nutrition/target','/api/nutrition/targets']);
 expect(fetcher.mock.calls[1][1]).toMatchObject({method:'PUT',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-CSRF-Token':'token value'}});
 expect(JSON.parse(fetcher.mock.calls[1][1].body)).toEqual({kcal:2400,protein:160,carbs:240,fat:80});
 await expect(nutrition.setTarget({kcal:0,protein:1,carbs:1,fat:1})).rejects.toMatchObject({code:'invalid_target',status:422,fields:['kcal']});
 await expect(nutrition.target()).rejects.toMatchObject({code:'network_error'});
 await expect(nutrition.target()).rejects.toMatchObject({code:'unexpected_error'});
 await expect(nutrition.targets()).rejects.toMatchObject({code:'unexpected_error'});
 const withTarget=await nutrition.day();expect(withTarget.target?.id).toBe('t');expect(withTarget.remaining?.kcal).toBe(720);
 await expect(nutrition.day()).rejects.toMatchObject({code:'unexpected_error'});
 await expect(nutrition.day()).rejects.toMatchObject({code:'unexpected_error'});
});
test('the_recipe_routes_and_food_deletion_follow_the_contract',async()=>{
 Object.defineProperty(document,'cookie',{configurable:true,value:'fitos_csrf=token%20value'});
 expect(readFileSync('contracts.lock','utf8')).toContain('4fa861d6146c2bf0a74ab11de914810007ccd8c4');
 const per={kcal:217,protein:10.3,carbs:31.2,fat:4.3,fiber:null,fiber_partial:false};
 const batch={kcal:434,protein:20.6,carbs:62.4,fat:8.6,fiber:null,fiber_partial:false};
 const detail={id:'r',name:'Gachas',servings:2,ingredients:[{food_id:'f',name:'Avena',quantity:80,unit:'g',nutrients:{kcal:296,protein:10.4,carbs:48,fat:5.6,fiber:null,fiber_partial:false}}],batch,per_serving:per};
 const summary={id:'r',name:'Gachas',servings:2,ingredient_count:1,per_serving:per};
 const saved={id:'e',name:'Gachas',source:'manual',quantity:0.5,unit:'serving',recipe_id:'r',kcal:108.5,protein:5.15,carbs:15.6,fat:2.15,fiber:null,date:'2026-12-01',meal_id:'m'};
 const input={name:'Gachas',servings:2,ingredients:[{food_id:'f',quantity:80,unit:'g'}]};
 const fetcher=vi.fn()
  .mockResolvedValueOnce(new Response(JSON.stringify([summary])))
  .mockResolvedValueOnce(new Response(JSON.stringify(detail)))
  .mockResolvedValueOnce(new Response(JSON.stringify(detail),{status:201}))
  .mockResolvedValueOnce(new Response(JSON.stringify(detail)))
  .mockResolvedValueOnce(new Response(JSON.stringify({...detail,id:'r2',name:'Gachas (copia)'}),{status:201}))
  .mockResolvedValueOnce(new Response(null,{status:204}))
  .mockResolvedValueOnce(new Response(JSON.stringify(saved),{status:201}))
  .mockResolvedValueOnce(new Response(null,{status:204}))
  .mockResolvedValueOnce(new Response(JSON.stringify({error:{code:'food_in_recipe',recipes:['Gachas','Tortitas']}}),{status:409}))
  .mockResolvedValueOnce(new Response(JSON.stringify({error:{code:'invalid_ingredients',fields:['ingredients']}}),{status:422}))
  .mockRejectedValueOnce(new Error('offline'))
  .mockResolvedValueOnce(new Response(JSON.stringify([{id:'bad'}])))
  .mockResolvedValueOnce(new Response(JSON.stringify({...detail,per_serving:{...per,fiber_partial:'no'}})));
 vi.stubGlobal('fetch',fetcher);
 expect((await nutrition.recipes())[0].name).toBe('Gachas');
 expect((await nutrition.recipe('r')).id).toBe('r');
 expect((await nutrition.createRecipe(input as never)).id).toBe('r');
 expect((await nutrition.updateRecipe('r',input as never)).id).toBe('r');
 expect((await nutrition.duplicateRecipe('r')).id).toBe('r2');
 await nutrition.deleteRecipe('r');
 expect((await nutrition.logRecipe({date:'2026-12-01',meal_id:'m',recipe_id:'r',servings:0.5})).recipe_id).toBe('r');
 await nutrition.deleteFood('f');
 await expect(nutrition.deleteFood('f')).rejects.toMatchObject({code:'food_in_recipe',status:409,recipes:['Gachas','Tortitas']});
 await expect(nutrition.createRecipe(input as never)).rejects.toMatchObject({code:'invalid_ingredients',status:422,fields:['ingredients']});
 await expect(nutrition.recipes()).rejects.toMatchObject({code:'network_error'});
 await expect(nutrition.recipes()).rejects.toMatchObject({code:'unexpected_error'});
 await expect(nutrition.recipe('r')).rejects.toMatchObject({code:'unexpected_error'});
 expect(fetcher.mock.calls.slice(0,8).map(call=>call[0])).toEqual(['/api/nutrition/recipes','/api/nutrition/recipes/r','/api/nutrition/recipes','/api/nutrition/recipes/r','/api/nutrition/recipes/r/duplicate','/api/nutrition/recipes/r','/api/nutrition/entries/recipe','/api/nutrition/foods/f']);
 expect(fetcher.mock.calls[2][1]).toMatchObject({method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-CSRF-Token':'token value'}});
 expect(JSON.parse(fetcher.mock.calls[2][1].body)).toEqual(input);
 expect(fetcher.mock.calls[3][1].method).toBe('PATCH');
 expect(JSON.parse(fetcher.mock.calls[3][1].body)).toEqual(input);
 expect(fetcher.mock.calls[4][1].method).toBe('POST');
 expect(JSON.parse(fetcher.mock.calls[6][1].body)).toEqual({date:'2026-12-01',meal_id:'m',recipe_id:'r',servings:0.5});
 expect(fetcher.mock.calls[7][1].method).toBe('DELETE');
});
