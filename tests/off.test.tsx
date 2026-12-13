import{createRequire}from'node:module';
import{act,cleanup,fireEvent,render,screen,waitFor,within}from'@testing-library/react';import{readFileSync}from'node:fs';import{colorLiterals,readCss,readSource,type Stylesheet}from'./style-helper';import{afterEach,beforeEach,expect,test,vi}from'vitest';
import{RecipeEditor,OFF_RECIPE_NOTE}from'../app/nutrition/RecipeEditor';import{DataPrivacy}from'../app/account/DataPrivacy';import{NutritionError}from'../app/nutrition/api';import{AddFood}from'../app/nutrition/AddFood';import{nutrition}from'../app/nutrition/api';import{off}from'../app/nutrition/off';import{OffCopyForm}from'../app/nutrition/OffCopyForm';import{validGtin}from'../app/nutrition/scan';import{ScanSheet}from'../app/nutrition/ScanSheet';
const router=vi.hoisted(()=>({push:vi.fn()}));vi.mock('next/navigation',()=>({useRouter:()=>router,usePathname:()=>'/app/ajustes/datos'}));vi.mock('../app/account/ProfileProvider',()=>({useProfile:()=>({status:'ready',profile:{timezone:'Europe/Madrid'}})}));
const product=(over:Record<string,unknown>={})=>({code:'8410000001013',name:'Avena integral',brand:'Marca Ejemplo',basis:'g',kcal:372,protein:13.5,carbs:58.7,fat:7,fiber:10,serving_size:40,complete:true,missing:[],coherence_warning:false,source_url:'https://world.openfoodfacts.org/product/8410000001013',attribution:'Datos de Open Food Facts (ODbL)',saved_food_id:null,...over});
const avena=product(),bebida=product({code:'8410000001037',name:'Bebida de avena',brand:null,basis:'ml',kcal:46,protein:1,carbs:6.7,fat:1.5,fiber:null,serving_size:null});
const galletas=product({code:'8410000001020',name:'Galletas de avena',kcal:480,protein:6,carbs:null,fat:null,fiber:null,serving_size:null,complete:false,missing:['carbs','fat']});
const page=(items:unknown[],over:Record<string,unknown>={})=>({query:'avena',page:1,page_size:20,total:items.length,has_more:false,items,...over});
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status});
const fetcher=vi.fn();
const open=async()=>{render(<AddFood selectedDate="2026-12-01"/>);await screen.findByRole('tab',{name:'Mis alimentos'});fireEvent.click(screen.getByRole('tab',{name:'Open Food Facts'}));};
const search=(text:string)=>{fireEvent.change(screen.getByLabelText('Buscar por nombre o marca'),{target:{value:text}});fireEvent.click(screen.getByRole('button',{name:'Buscar'}));};
const typeCode=(text:string)=>{const field=screen.getByLabelText('Código de barras');fireEvent.change(field,{target:{value:text}});fireEvent.submit(field.closest('form')!);};
beforeEach(()=>{fetcher.mockReset();vi.stubGlobal('fetch',fetcher);vi.spyOn(nutrition,'meals').mockResolvedValue([{id:'m',name:'Desayuno',position:1}]);vi.spyOn(nutrition,'foods').mockResolvedValue([]);});
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();vi.restoreAllMocks();});
test('a_product_is_found_by_its_barcode',async()=>{
 expect(readFileSync('contracts.lock','utf8')).toContain('8700a035e728798d45ed4ab4748b0bfc76e6d2e4');
 fetcher.mockResolvedValueOnce(json({...avena,cached:false})).mockResolvedValueOnce(json({...avena}));
 const found=await off.product('8410000001013');
 expect(fetcher.mock.calls[0][0]).toBe('/api/nutrition/off/products/8410000001013');
 expect(found).toMatchObject({basis:'g',kcal:372,protein:13.5,carbs:58.7,fat:7,fiber:10,serving_size:40,complete:true,missing:[],coherence_warning:false,source_url:'https://world.openfoodfacts.org/product/8410000001013',attribution:'Datos de Open Food Facts (ODbL)',saved_food_id:null,cached:false});
 await expect(off.product('8410000001013')).rejects.toMatchObject({code:'unexpected_error'});
});
test('the_add_food_screen_offers_mis_alimentos_and_open_food_facts',async()=>{
 render(<AddFood selectedDate="2026-12-01"/>);
 const mine=await screen.findByRole('tab',{name:'Mis alimentos'});
 expect(mine.getAttribute('aria-selected')).toBe('true');expect(screen.getByLabelText('Buscar alimento')).toBeTruthy();expect(screen.getByRole('button',{name:'Crear alimento manual'})).toBeTruthy();
 fireEvent.click(screen.getByRole('tab',{name:'Open Food Facts'}));
 expect(screen.getByRole('tab',{name:'Open Food Facts'}).getAttribute('aria-selected')).toBe('true');
 expect(screen.getByLabelText('Buscar por nombre o marca')).toBeTruthy();expect(screen.getByRole('button',{name:'Buscar'})).toBeTruthy();expect(screen.getByLabelText('Código de barras')).toBeTruthy();expect(screen.getByRole('button',{name:'Crear alimento manual'})).toBeTruthy();
 expect(fetcher).not.toHaveBeenCalled();
});
test('the_search_shows_loading_and_then_its_results',async()=>{
 let resolve!:(value:Response)=>void;fetcher.mockReturnValueOnce(new Promise<Response>(done=>{resolve=done;}));
 await open();search('avena');
 expect(screen.getByText('Buscando en Open Food Facts…')).toBeTruthy();
 await act(async()=>{resolve(json(page([avena,bebida,galletas])));});
 const rows=await screen.findAllByRole('listitem');expect(rows).toHaveLength(3);
 expect(screen.queryByText('Buscando en Open Food Facts…')).toBeNull();
 expect(within(rows[0]).getByText('Avena integral')).toBeTruthy();expect(within(rows[0]).getByText('Marca Ejemplo')).toBeTruthy();expect(within(rows[0]).getByText('372 kcal por 100 g')).toBeTruthy();expect(within(rows[0]).getByText('Ración 40 g')).toBeTruthy();expect(within(rows[0]).getByText('Open Food Facts')).toBeTruthy();
 expect(within(rows[1]).getByText('46 kcal por 100 ml')).toBeTruthy();
 expect(within(rows[2]).getByText(/Datos incompletos/)).toBeTruthy();expect(within(rows[0]).queryByText(/Datos incompletos/)).toBeNull();
});
test('a_search_returns_products_in_the_service_order',async()=>{
 fetcher.mockResolvedValueOnce(json(page([avena,bebida,galletas])));
 await open();search('avena');
 await screen.findAllByRole('listitem');
 expect(fetcher.mock.calls[0][0]).toBe('/api/nutrition/off/search?q=avena&page=1');
 expect(screen.getAllByRole('listitem').map(row=>within(row).getByRole('strong'as never).textContent)).toEqual(['Avena integral','Bebida de avena','Galletas de avena']);
 expect(screen.queryByRole('button',{name:'Ver más'})).toBeNull();
 fetcher.mockResolvedValueOnce(json({...page([avena]),page:'1'}));search('avena integral');
 await screen.findByText(/No se ha podido consultar Open Food Facts/);
});
test('a_search_with_no_products_is_empty_and_not_unavailable',async()=>{
 fetcher.mockResolvedValueOnce(json(page([],{query:'zzzxq',total:0})));
 await open();search('zzzxq');
 await screen.findByText('Sin resultados');expect(screen.getByText(/ortografía/)).toBeTruthy();expect(screen.queryByText(/no está disponible/)).toBeNull();expect(screen.queryAllByRole('listitem')).toHaveLength(0);
});
test('a_query_shorter_than_2_or_longer_than_100_characters_is_rejected',async()=>{
 await open();
 for(const text of ['','a','x'.repeat(101)]){search(text);expect((await screen.findByRole('alert')).textContent).toBe('Escribe entre 2 y 100 caracteres');}
 expect(fetcher).not.toHaveBeenCalled();
});
test('more_results_are_appended',async()=>{
 const many=(from:number,count:number)=>Array.from({length:count},(_,i)=>product({code:String(84100000000000+from+i),name:`Producto ${from+i}`}));
 fetcher.mockResolvedValueOnce(json(page(many(1,20),{total:45,has_more:true}))).mockResolvedValueOnce(json(page(many(21,20),{total:45,page:2,has_more:true}))).mockResolvedValueOnce(json(page(many(41,5),{total:45,page:3,has_more:false})));
 await open();search('producto');
 await screen.findByText('Producto 1');expect(screen.getAllByRole('listitem')).toHaveLength(20);
 fireEvent.click(screen.getByRole('button',{name:'Ver más'}));await screen.findByText('Producto 21');
 expect(screen.getAllByRole('listitem')).toHaveLength(40);expect(screen.getByText('Producto 1')).toBeTruthy();expect(fetcher.mock.calls[1][0]).toBe('/api/nutrition/off/search?q=producto&page=2');
 fireEvent.click(screen.getByRole('button',{name:'Ver más'}));await screen.findByText('Producto 45');
 expect(screen.getAllByRole('listitem')).toHaveLength(45);expect(screen.queryByRole('button',{name:'Ver más'})).toBeNull();
});
test('a_typed_code_is_cleaned_of_spaces_and_hyphens',async()=>{
 fetcher.mockResolvedValueOnce(json({...avena,cached:false}));
 await open();typeCode(' 841-000 0001013 ');
 await screen.findByText('Avena integral');
 expect(fetcher.mock.calls[0][0]).toBe('/api/nutrition/off/products/8410000001013');
 fireEvent.click(screen.getByRole('button',{name:'Ver producto Avena integral'}));
 const detail=screen.getByRole('region',{name:'Detalle del producto'});
 expect(within(detail).getByRole('heading',{name:'Avena integral'})).toBeTruthy();expect(within(detail).getByText('372 kcal')).toBeTruthy();expect(within(detail).getByText('Ración')).toBeTruthy();
 fireEvent.click(within(detail).getByRole('button',{name:'Volver'}));expect(screen.queryByRole('region',{name:'Detalle del producto'})).toBeNull();
});
test('a_malformed_barcode_is_rejected_without_calling_the_service',async()=>{
 await open();
 for(const text of ['12345','84100000010a','841000000101071','   ']){typeCode(text);expect((await screen.findByRole('alert')).textContent).toBe('Escribe 8, 12, 13 o 14 dígitos');}
 expect(fetcher).not.toHaveBeenCalled();
 for(const code of ['84100009','841000000108','8410000001013','84100000010107']){fetcher.mockResolvedValueOnce(json({...avena,code,cached:false}));typeCode(code);await waitFor(()=>expect(fetcher).toHaveBeenLastCalledWith(`/api/nutrition/off/products/${code}`,expect.anything()));await waitFor(()=>expect(screen.queryByText('Buscando en Open Food Facts…')).toBeNull());}
 expect(fetcher).toHaveBeenCalledTimes(4);
});
test('an_unknown_code_is_not_found_and_not_cached',async()=>{
 fetcher.mockImplementation(()=>Promise.resolve(json({error:{code:'product_not_found'}},404)));
 await open();typeCode('8412345678905');await screen.findByText('No hemos encontrado ese código');
 typeCode('8412345678905');await waitFor(()=>expect(fetcher).toHaveBeenCalledTimes(2));await screen.findByText('No hemos encontrado ese código');
 expect(fetcher.mock.calls.map(call=>call[0])).toEqual(Array(2).fill('/api/nutrition/off/products/8412345678905'));
 expect(within(screen.getByRole('alert')).getByRole('button',{name:'Crear alimento manual'})).toBeTruthy();
});
test('a_code_that_is_not_found_offers_a_manual_food',async()=>{
 fetcher.mockResolvedValueOnce(json({error:{code:'product_not_found'}},404));
 await open();typeCode('8412345678905');
 const alert=await screen.findByRole('alert');expect(within(alert).getByText('No hemos encontrado ese código')).toBeTruthy();expect(within(alert).getByText('Código 8412345678905')).toBeTruthy();
 fireEvent.click(within(alert).getByRole('button',{name:'Crear alimento manual'}));
 expect(screen.getByRole('heading',{name:'Crear alimento manual'})).toBeTruthy();expect(screen.getByLabelText('Nombre')).toBeTruthy();
});
test('an_unavailable_service_is_never_an_empty_search',async()=>{
 fetcher.mockResolvedValueOnce(json({error:{code:'off_unavailable',reason:'timeout',retry_after_s:5}},503)).mockResolvedValueOnce(json(page([avena])));
 await open();search('avena');
 await screen.findByText('Open Food Facts no está disponible ahora. Tus alimentos siguen funcionando.');
 expect(screen.queryByText('Sin resultados')).toBeNull();expect(screen.queryByText('No hemos encontrado ese código')).toBeNull();
 const retry=screen.getByRole('button',{name:'Reintentar'}) as HTMLButtonElement;expect(retry.disabled).toBe(true);expect(screen.getByText('Puedes reintentar en 5 s')).toBeTruthy();
 await waitFor(()=>expect((screen.getByRole('button',{name:'Reintentar'}) as HTMLButtonElement).disabled).toBe(false),{timeout:7000});
 expect(fetcher).toHaveBeenCalledTimes(1);
 fireEvent.click(screen.getByRole('button',{name:'Reintentar'}));
 await screen.findByText('Avena integral');expect(fetcher.mock.calls[1][0]).toBe('/api/nutrition/off/search?q=avena&page=1');
 fireEvent.click(screen.getByRole('tab',{name:'Mis alimentos'}));expect(screen.getByLabelText('Buscar alimento')).toBeTruthy();
},15000);
const copy={id:'f1',name:'Avena integral',brand:'Marca Ejemplo',barcode:'8410000001013',basis:'g',kcal:372,protein:13.5,carbs:58.7,fat:7,fiber:10,serving_size:40,source:'off'};
const manual={...copy,id:'f2',name:'Pan casero',brand:null,barcode:null,source:'manual'};
const posts=()=>fetcher.mock.calls.filter(call=>(call[1] as RequestInit|undefined)?.method==='POST');
const body=(call:unknown[])=>JSON.parse(String((call[1] as RequestInit).body));
const openDetail=async(code:string,found:Record<string,unknown>,name:string)=>{fetcher.mockResolvedValueOnce(json({...found,cached:false}));await open();typeCode(code);fireEvent.click(await screen.findByRole('button',{name:`Ver producto ${name}`}));return screen.getByRole('region',{name:'Detalle del producto'});};
test('a_product_is_saved_as_a_local_copy',async()=>{
 document.cookie='fitos_csrf=tok';
 fetcher.mockResolvedValueOnce(json(copy,201)).mockResolvedValueOnce(json({...copy,source:'manual'},201)).mockResolvedValueOnce(json({name:'x'},201));
 const saved=await off.saveCopy('8410000001013');
 expect(fetcher.mock.calls[0][0]).toBe('/api/nutrition/foods/off');
 const init=fetcher.mock.calls[0][1] as RequestInit;expect(init.method).toBe('POST');expect((init.headers as Record<string,string>)['X-CSRF-Token']).toBe('tok');expect(JSON.parse(String(init.body))).toEqual({code:'8410000001013'});
 expect(saved).toMatchObject({name:'Avena integral',brand:'Marca Ejemplo',barcode:'8410000001013',basis:'g',kcal:372,protein:13.5,carbs:58.7,fat:7,fiber:10,serving_size:40,source:'off'});
 await expect(off.saveCopy('8410000001013')).rejects.toMatchObject({code:'unexpected_error'});
 await expect(off.saveCopy('8410000001013')).rejects.toMatchObject({code:'unexpected_error'});
});
test('the_product_detail_shows_its_values_and_actions',async()=>{
 const detail=await openDetail('8410000001013',avena,'Avena integral');
 expect(within(detail).getByRole('heading',{name:'Avena integral'})).toBeTruthy();expect(within(detail).getByText('Marca Ejemplo')).toBeTruthy();
 for(const text of ['372 kcal','13,5 g','58,7 g','7,0 g','10,0 g','40 g'])expect(within(detail).getByText(text)).toBeTruthy();
 expect(within(detail).getByText('Energía por 100 g')).toBeTruthy();
 expect(within(detail).getByText('Datos de Open Food Facts (ODbL)')).toBeTruthy();expect(within(detail).getByRole('link',{name:'Ver en Open Food Facts'}).getAttribute('href')).toBe('https://world.openfoodfacts.org/product/8410000001013');
 expect(within(detail).getByRole('button',{name:'Guardar y añadir al día'})).toBeTruthy();expect(within(detail).getByRole('button',{name:'Corregir y guardar'})).toBeTruthy();expect(within(detail).queryByRole('button',{name:'Completar y guardar'})).toBeNull();
 fireEvent.click(within(detail).getByRole('button',{name:'Volver'}));
 fetcher.mockResolvedValueOnce(json({...galletas,cached:false}));typeCode('8410000001020');
 fireEvent.click(await screen.findByRole('button',{name:'Ver producto Galletas de avena'}));
 const gaps=screen.getByRole('region',{name:'Detalle del producto'});
 expect(within(gaps).getByText('Datos incompletos: falta carbohidratos, grasa')).toBeTruthy();expect(within(gaps).getByRole('button',{name:'Completar y guardar'})).toBeTruthy();expect(within(gaps).queryByRole('button',{name:'Corregir y guardar'})).toBeNull();expect(within(gaps).queryByRole('button',{name:'Guardar y añadir al día'})).toBeNull();
});
test('an_incomplete_product_is_labeled_and_keeps_its_gaps',async()=>{
 const detail=await openDetail('8410000001020',galletas,'Galletas de avena');
 expect(within(detail).getByText('Datos incompletos: falta carbohidratos, grasa')).toBeTruthy();
 expect(within(detail).getByText('480 kcal')).toBeTruthy();expect(within(detail).getByText('6,0 g')).toBeTruthy();
 expect(within(detail).getAllByText('Sin dato')).toHaveLength(3);expect(within(detail).queryByText(/^0[ ,]/)).toBeNull();
 expect(within(detail).getAllByRole('button').map(button=>button.textContent)).toEqual(['Volver','Completar y guardar']);
 expect(posts()).toHaveLength(0);
});
test('values_that_do_not_add_up_are_flagged',async()=>{
 const odd=product({code:'8410000001044',name:'Producto raro',brand:null,kcal:900,protein:10,carbs:10,fat:5,fiber:null,serving_size:null,coherence_warning:true});
 const detail=await openDetail('8410000001044',odd,'Producto raro');
 expect(within(detail).getByText('Los datos no cuadran')).toBeTruthy();expect(within(detail).getByRole('button',{name:'Guardar y añadir al día'})).toBeTruthy();
 fireEvent.click(within(detail).getByRole('button',{name:'Volver'}));
 fetcher.mockResolvedValueOnce(json({...avena,cached:false}));typeCode('8410000001013');
 fireEvent.click(await screen.findByRole('button',{name:'Ver producto Avena integral'}));
 expect(screen.queryByText('Los datos no cuadran')).toBeNull();
});
test('a_product_with_missing_macros_is_saved_only_with_corrections',async()=>{
 const detail=await openDetail('8410000001020',galletas,'Galletas de avena');
 fireEvent.click(within(detail).getByRole('button',{name:'Completar y guardar'}));
 const form=screen.getByRole('form',{name:'Copia del producto'});
 expect((within(form).getByLabelText('Nombre') as HTMLInputElement).value).toBe('Galletas de avena');expect((within(form).getByLabelText('kcal por 100') as HTMLInputElement).value).toBe('480');expect((within(form).getByLabelText('Proteína por 100') as HTMLInputElement).value).toBe('6');
 expect(within(form).getByLabelText(/^Carbohidratos por 100/).getAttribute('aria-invalid')).toBe('true');expect(within(form).getByLabelText(/^Grasa por 100/).getAttribute('aria-invalid')).toBe('true');expect(within(form).getAllByText('Falta este valor')).toHaveLength(2);
 fetcher.mockResolvedValueOnce(json({error:{code:'invalid_food',fields:['carbs','fat']}},422));
 fireEvent.submit(form);
 await waitFor(()=>expect(within(form).getAllByRole('alert')).toHaveLength(2));
 expect(posts()).toHaveLength(1);expect(body(posts()[0])).toEqual({code:'8410000001020'});expect(screen.queryByText('Copia guardada')).toBeNull();
 fetcher.mockResolvedValueOnce(json({...copy,id:'f3',name:'Galletas de avena',barcode:'8410000001020',kcal:480,protein:6,carbs:70,fat:20,fiber:null,serving_size:null},201));
 fireEvent.change(within(form).getByLabelText(/^Carbohidratos por 100/),{target:{value:'70'}});fireEvent.change(within(form).getByLabelText(/^Grasa por 100/),{target:{value:'20'}});
 fireEvent.submit(form);
 await screen.findByRole('region',{name:'Copia guardada'});
 expect(body(posts()[1])).toEqual({code:'8410000001020',overrides:{carbs:70,fat:20}});
});
test('a_copy_is_saved_with_corrected_values_and_stays_editable',async()=>{
 const detail=await openDetail('8410000001013',avena,'Avena integral');
 fireEvent.click(within(detail).getByRole('button',{name:'Corregir y guardar'}));
 const form=screen.getByRole('form',{name:'Copia del producto'});
 fetcher.mockResolvedValueOnce(json({...copy,kcal:380,serving_size:50},201));
 fireEvent.change(within(form).getByLabelText('kcal por 100'),{target:{value:'380'}});fireEvent.change(within(form).getByLabelText('Tamaño de ración (opcional)'),{target:{value:'50'}});
 fireEvent.submit(form);
 await screen.findByRole('region',{name:'Copia guardada'});
 expect(body(posts()[0])).toEqual({code:'8410000001013',overrides:{kcal:380,serving_size:50}});
 fetcher.mockResolvedValueOnce(json({...copy,kcal:385,serving_size:50}));
 const edited=await nutrition.updateFood('f1',{kcal:385});
 const patch=fetcher.mock.calls[fetcher.mock.calls.length-1];expect(patch[0]).toBe('/api/nutrition/foods/f1');expect((patch[1] as RequestInit).method).toBe('PATCH');
 expect(edited).toMatchObject({kcal:385,source:'off',barcode:'8410000001013',serving_size:50,protein:13.5});
 expect(fetcher.mock.calls.filter(call=>String(call[0]).startsWith('/api/nutrition/off/'))).toHaveLength(1);
});
test('a_saved_product_is_logged_with_a_computed_snapshot',async()=>{
 const detail=await openDetail('8410000001013',avena,'Avena integral');
 fetcher.mockResolvedValueOnce(json(copy,201));
 fireEvent.click(within(detail).getByRole('button',{name:'Guardar y añadir al día'}));
 await screen.findByRole('heading',{name:'Cantidad y comida'});
 expect(body(posts()[0])).toEqual({code:'8410000001013'});
 fireEvent.change(screen.getByLabelText('Cantidad'),{target:{value:'50'}});
 expect(screen.getByText(/186 kcal · P 6,8 g/)).toBeTruthy();
 const entry={id:'e1',date:'2026-12-01',meal_id:'m',name:'Avena integral',source:'manual',quantity:50,unit:'g',kcal:186,protein:6.75,carbs:29.35,fat:3.5,fiber:5};
 fetcher.mockResolvedValueOnce(json(entry,201));
 fireEvent.click(screen.getByRole('button',{name:'Guardar en el día'}));
 await waitFor(()=>expect(router.push).toHaveBeenCalledWith('/app/nutricion?fecha=2026-12-01'));
 expect(body(posts()[1])).toEqual({date:'2026-12-01',meal_id:'m',food_id:'f1',quantity:50,unit:'g'});
 fetcher.mockResolvedValueOnce(json({...copy,kcal:400}));
 expect(await nutrition.updateFood('f1',{kcal:400})).toMatchObject({kcal:400});
 expect(entry).toMatchObject({kcal:186,protein:6.75,carbs:29.35,fat:3.5,fiber:5,source:'manual'});
});
test('a_looked_up_product_shows_the_member_s_copy',async()=>{
 vi.spyOn(nutrition,'foods').mockResolvedValue([copy as never]);
 const detail=await openDetail('8410000001013',{...avena,saved_food_id:'f1'},'Avena integral');
 expect(within(detail).queryByRole('button',{name:'Guardar y añadir al día'})).toBeNull();expect(within(detail).queryByRole('button',{name:'Corregir y guardar'})).toBeNull();
 fireEvent.click(within(detail).getByRole('button',{name:'Ver mi copia'}));
 const mine=await screen.findByRole('region',{name:'Detalle del alimento'});
 expect(within(mine).getByRole('heading',{name:'Avena integral'})).toBeTruthy();expect(within(mine).getByText('372 kcal')).toBeTruthy();
 expect(posts()).toHaveLength(0);
});
test('the_attribution_shows_on_open_food_facts_foods_only',async()=>{
 const text='Datos de Open Food Facts (ODbL)';
 const detail=await openDetail('8410000001013',avena,'Avena integral');
 expect(within(detail).getByText(text)).toBeTruthy();expect(within(detail).getByRole('link',{name:'Ver en Open Food Facts'})).toBeTruthy();
 cleanup();
 vi.spyOn(nutrition,'foods').mockResolvedValue([copy as never,manual as never]);
 render(<AddFood selectedDate="2026-12-01"/>);
 fireEvent.click(await screen.findByRole('button',{name:'Ver detalle de Avena integral'}));
 const mine=screen.getByRole('region',{name:'Detalle del alimento'});expect(within(mine).getByText(text)).toBeTruthy();expect(within(mine).getByRole('link',{name:'Ver en Open Food Facts'}).getAttribute('href')).toBe('https://world.openfoodfacts.org/product/8410000001013');
 fireEvent.click(within(mine).getByRole('button',{name:'Elegir alimento'}));
 const step=(await screen.findByRole('heading',{name:'Cantidad y comida'})).closest('section')!;expect(within(step).getByText(text)).toBeTruthy();
 cleanup();
 render(<AddFood selectedDate="2026-12-01"/>);
 fireEvent.click(await screen.findByRole('button',{name:'Ver detalle de Pan casero'}));
 expect(screen.queryByText(text)).toBeNull();
 fireEvent.click(within(screen.getByRole('region',{name:'Detalle del alimento'})).getByRole('button',{name:'Elegir alimento'}));
 await screen.findByRole('heading',{name:'Cantidad y comida'});expect(screen.queryByText(text)).toBeNull();
});

// Barcode scanning (T06): the browser, camera and detector are simulated, never real hardware.
type Phone={coarse?:boolean;secure?:boolean;detector?:boolean;formats?:string[];devices?:{kind:string}[]|null;media?:boolean};
const restore:(()=>void)[]=[];
const define=(target:object,key:string,value:unknown)=>{const had=Object.getOwnPropertyDescriptor(target,key);Object.defineProperty(target,key,{value,configurable:true,writable:true});restore.push(()=>{if(had)Object.defineProperty(target,key,had);else delete (target as Record<string,unknown>)[key];});};
const rig=(options:Phone={},reads:{rawValue:string}[][]=[])=>{
 vi.useFakeTimers();
 const tracks=[{stop:vi.fn()},{stop:vi.fn()}],stream={getTracks:()=>tracks};
 const getUserMedia=vi.fn(async()=>stream),detect=vi.fn(async()=>reads.shift()||[]);
 define(window,'matchMedia',(query:string)=>({matches:(options.coarse??true)&&query==='(pointer: coarse)',media:query,addEventListener(){},removeEventListener(){}}));
 define(window,'isSecureContext',options.secure??true);
 if(options.detector??true){
  class Detector{static getSupportedFormats=async()=>options.formats??['ean_13','ean_8','upc_a','qr_code'];constructor(public options?:unknown){}detect=detect;}
  define(globalThis,'BarcodeDetector',Detector);
 }else define(globalThis,'BarcodeDetector',undefined);
 define(navigator,'mediaDevices',options.media===false?undefined:{getUserMedia,enumerateDevices:async()=>options.devices??[{kind:'videoinput'},{kind:'audioinput'}]});
 define(HTMLMediaElement.prototype,'play',vi.fn(async()=>undefined));
 return{tracks,getUserMedia,detect};
};
const flush=async(ms=0)=>{await act(async()=>{await vi.advanceTimersByTimeAsync(ms);});};
const openScan=async()=>{render(<AddFood selectedDate="2026-12-01"/>);await flush();fireEvent.click(screen.getByRole('tab',{name:'Open Food Facts'}));await flush();};
const tap=async()=>{fireEvent.click(screen.getByRole('button',{name:'Escanear código'}));await flush();};
afterEach(()=>{while(restore.length)restore.pop()!();});
test('a_check_digit_is_validated_for_ean_13_ean_8_and_upc_a',()=>{
 expect(validGtin('8410000001013')).toBe(true);expect(validGtin('8410000001014')).toBe(false);
 expect(validGtin('96385074')).toBe(true);expect(validGtin('96385075')).toBe(false);
 expect(validGtin('036000291452')).toBe(true);expect(validGtin('036000291453')).toBe(false);
 expect(validGtin('84100000010')).toBe(false);expect(validGtin('84100000010130')).toBe(false);expect(validGtin('84100000010A3')).toBe(false);expect(validGtin('')).toBe(false);
});
test('the_camera_reads_a_code_after_an_explicit_tap',async()=>{
 const phone=rig({},[[],[{rawValue:'8410000001013'}]]);
 fetcher.mockResolvedValueOnce(json({...avena,cached:false}));
 await openScan();
 expect(phone.getUserMedia).not.toHaveBeenCalled();
 await tap();
 expect(phone.getUserMedia).toHaveBeenCalledTimes(1);
 const dialog=screen.getByRole('dialog',{name:'Escanear código de barras'});
 expect(within(dialog).getByText('Apunta la cámara al código de barras')).toBeTruthy();expect(dialog.querySelector('video')).toBeTruthy();
 expect(fetcher).not.toHaveBeenCalled();
 await flush(250);expect(fetcher).not.toHaveBeenCalled();
 await flush(250);
 expect(fetcher).toHaveBeenCalledTimes(1);expect(fetcher.mock.calls[0][0]).toBe('/api/nutrition/off/products/8410000001013');
 expect(screen.queryByRole('dialog')).toBeNull();
 expect(screen.getByRole('heading',{name:'Avena integral'})).toBeTruthy();
 phone.tracks.forEach(track=>expect(track.stop).toHaveBeenCalled());
});
test('only_the_digits_of_the_code_are_sent',async()=>{
 const phone=rig({},[[{rawValue:'8410000001013'}]]);
 const toBlob=vi.spyOn(HTMLCanvasElement.prototype,'toBlob'),toUrl=vi.spyOn(HTMLCanvasElement.prototype,'toDataURL'),blob=vi.spyOn(globalThis,'Blob'),store=vi.spyOn(Storage.prototype,'setItem'),scripts=document.querySelectorAll('script').length;
 fetcher.mockResolvedValueOnce(json({...avena,cached:false}));
 await openScan();await tap();await flush(250);
 expect(fetcher).toHaveBeenCalledTimes(1);expect(fetcher.mock.calls[0][0]).toBe('/api/nutrition/off/products/8410000001013');
 expect(fetcher.mock.calls[0][1]?.body).toBeUndefined();expect([undefined,'GET']).toContain(fetcher.mock.calls[0][1]?.method);
 expect(phone.detect).toHaveBeenCalledWith(expect.any(HTMLVideoElement));
 expect(toBlob).not.toHaveBeenCalled();expect(toUrl).not.toHaveBeenCalled();expect(blob).not.toHaveBeenCalled();expect(store).not.toHaveBeenCalled();
 expect(document.querySelectorAll('script').length).toBe(scripts);
 for(const name of ['scan.ts','ScanSheet.tsx','OffSearch.tsx']){
  const source=readSource(`app/nutrition/${name}`);
  expect(source.imports.filter(specifier=>!specifier.startsWith('.')&&!specifier.startsWith('react')),name).toEqual([]);
  expect(source.mentions('canvas'),name).toBe(false);
  expect(source.calls.filter(call=>call.callee.endsWith('createElement')&&call.args[0]?.toLowerCase()==='script'),name).toEqual([]);
 }
});
test('a_read_with_a_wrong_check_digit_is_ignored',async()=>{
 const phone=rig({},[[{rawValue:'8410000001014'}],[{rawValue:'abc'}],[{rawValue:'8410000001013'}]]);
 const onCode=vi.fn(),onTyped=vi.fn(),onError=vi.fn(),onClose=vi.fn();
 render(<ScanSheet onCode={onCode} onTyped={onTyped} onError={onError} onClose={onClose}/>);
 await flush();await flush(250);
 expect(phone.detect).toHaveBeenCalledTimes(1);expect(onCode).not.toHaveBeenCalled();expect(phone.tracks[0].stop).not.toHaveBeenCalled();
 await flush(250);expect(onCode).not.toHaveBeenCalled();
 await flush(250);expect(onCode).toHaveBeenCalledTimes(1);expect(onCode).toHaveBeenCalledWith('8410000001013');
 expect(phone.tracks[0].stop).toHaveBeenCalled();
});
test('the_camera_always_stops',async()=>{
 let phone=rig();
 fetcher.mockResolvedValue(json({...avena,cached:false}));
 await openScan();await tap();
 fireEvent.click(screen.getByRole('button',{name:'Cerrar'}));await flush();
 phone.tracks.forEach(track=>expect(track.stop).toHaveBeenCalled());expect(screen.queryByRole('dialog')).toBeNull();
 const calls=phone.detect.mock.calls.length;await flush(1000);expect(phone.detect.mock.calls.length).toBe(calls);
 await tap();expect(phone.getUserMedia).toHaveBeenCalledTimes(2);
 const second=phone.getUserMedia.mock.results.length;expect(second).toBe(2);
 phone.tracks.forEach(track=>track.stop.mockClear());
 cleanup();await flush(1000);
 phone.tracks.forEach(track=>expect(track.stop).toHaveBeenCalled());
 const idle=phone.detect.mock.calls.length;await flush(1000);expect(phone.detect.mock.calls.length).toBe(idle);
 phone=rig({},[[{rawValue:'8410000001013'}]]);
 await openScan();await tap();await flush(250);
 phone.tracks.forEach(track=>expect(track.stop).toHaveBeenCalled());expect(screen.queryByRole('dialog')).toBeNull();
 const after=phone.detect.mock.calls.length;await flush(1000);expect(phone.detect.mock.calls.length).toBe(after);
});
test('a_denied_camera_falls_back_to_typing',async()=>{
 const phone=rig();phone.getUserMedia.mockRejectedValueOnce(Object.assign(new Error('denied'),{name:'NotAllowedError'}));
 await openScan();await tap();await flush();
 // OFF-R10 (nature-overhaul): the failure stays inside the sheet with its typed-code field focused.
 const sheet=screen.getByRole('dialog',{name:'Escanear código de barras'});
 expect(screen.getAllByText('No tenemos permiso para usar la cámara. Escribe el código.')).toHaveLength(1);
 expect(within(sheet).getByText('No tenemos permiso para usar la cámara. Escribe el código.')).toBeTruthy();
 expect(document.activeElement).toBe(within(sheet).getByLabelText('Escribir código'));
 fireEvent.click(within(sheet).getByRole('button',{name:'Cerrar'}));await flush();
 expect(screen.queryByRole('dialog')).toBeNull();expect(screen.getAllByText('No tenemos permiso para usar la cámara. Escribe el código.')).toHaveLength(1);
 fetcher.mockResolvedValueOnce(json({...avena,cached:false}));typeCode('8410000001013');await flush();
 expect(fetcher.mock.calls[0][0]).toBe('/api/nutrition/off/products/8410000001013');expect(screen.getByText('Avena integral')).toBeTruthy();
});
test('an_unsupported_browser_or_page_falls_back_to_typing',async()=>{
 const cases:[Phone,string][]=[[{detector:false},'Este navegador no puede leer códigos con la cámara. Escribe el código.'],[{secure:false},'La cámara solo está disponible en una página segura (HTTPS). Escribe el código.'],[{devices:[{kind:'audioinput'}]},'Este dispositivo no tiene cámara. Escribe el código.'],[{formats:['qr_code']},'Este navegador no puede leer códigos con la cámara. Escribe el código.']];
 for(const[options,line]of cases){
  while(restore.length)restore.pop()!();cleanup();fetcher.mockReset();
  const phone=rig(options);await openScan();
  expect(screen.queryByRole('button',{name:'Escanear código'})).toBeNull();expect(screen.getAllByText(line)).toHaveLength(1);expect(phone.getUserMedia).not.toHaveBeenCalled();
  fetcher.mockResolvedValueOnce(json({...avena,cached:false}));typeCode('8410000001013');await flush();expect(screen.getByText('Avena integral')).toBeTruthy();
 }
});
test('over_plain_http_the_page_explains_that_the_camera_is_not_available',async()=>{
 const phone=rig({secure:false,media:false});await openScan();
 expect(screen.queryByRole('button',{name:'Escanear código'})).toBeNull();expect(screen.getByText(/La cámara solo está disponible en una página segura/)).toBeTruthy();
 fetcher.mockResolvedValueOnce(json({...avena,cached:false}));typeCode('8410000001013');await flush();
 expect(fetcher.mock.calls[0][0]).toBe('/api/nutrition/off/products/8410000001013');expect(phone.getUserMedia).not.toHaveBeenCalled();
});
test('desktop_offers_only_the_typed_code',async()=>{
 const phone=rig({coarse:false});await openScan();
 expect(screen.queryByRole('button',{name:'Escanear código'})).toBeNull();expect(screen.getByLabelText('Código de barras')).toBeTruthy();
 expect(screen.getByText('El escaneo con cámara solo está disponible en móviles y tablets. Escribe el código.')).toBeTruthy();
 expect(phone.getUserMedia).not.toHaveBeenCalled();
});
test('an_unreadable_code_is_explained_without_blocking',async()=>{
 const phone=rig();
 const onCode=vi.fn(),onTyped=vi.fn(),onError=vi.fn(),onClose=vi.fn();
 render(<ScanSheet onCode={onCode} onTyped={onTyped} onError={onError} onClose={onClose}/>);
 await flush(19000);expect(screen.queryByText('No se puede leer el código. Prueba con más luz o escríbelo.')).toBeNull();
 await flush(1000);
 expect(screen.getByText('No se puede leer el código. Prueba con más luz o escríbelo.')).toBeTruthy();
 const field=screen.getByLabelText('Escribir código');fireEvent.change(field,{target:{value:'8410000001013'}});fireEvent.submit(field.closest('form')!);
 expect(onTyped).toHaveBeenCalledWith('8410000001013');
 fireEvent.click(screen.getByRole('button',{name:'Cerrar'}));expect(onClose).toHaveBeenCalled();
 expect(phone.getUserMedia).toHaveBeenCalledTimes(1);
});

// T07: recipes rule, Ajustes attribution and the responsive stylesheet audit.
const offCopy={id:'copy',name:'Avena integral',basis:'g',kcal:372,protein:13.5,carbs:58.7,fat:7,fiber:10,serving_size:40,source:'off',brand:'Marca Ejemplo',barcode:'8410000001013'};
const manualFood={id:'pan',name:'Pan casero',basis:'g',kcal:250,protein:8,carbs:50,fat:2,fiber:null,serving_size:null,source:'manual',brand:null,barcode:null};
test('a_copy_cannot_be_a_recipe_ingredient',async()=>{
 vi.spyOn(nutrition,'foods').mockResolvedValue([offCopy as never,manualFood as never]);
 const create=vi.spyOn(nutrition,'createRecipe').mockResolvedValue({id:'r9'} as never);
 render(<RecipeEditor/>);
 await screen.findByLabelText('Nombre');
 fireEvent.change(screen.getByLabelText('Nombre'),{target:{value:'Gachas'}});
 fireEvent.click(screen.getByRole('button',{name:'Continuar'}));
 await screen.findByLabelText('Buscar ingrediente');
 expect(screen.getByText(OFF_RECIPE_NOTE)).toBeTruthy();
 expect(OFF_RECIPE_NOTE).toBe('Los alimentos de Open Food Facts no se pueden usar en recetas; crea un alimento manual con sus valores');
 expect(screen.queryByRole('button',{name:'Añadir Avena integral'})).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'Añadir Pan casero'}));
 fireEvent.click(screen.getByRole('button',{name:'Continuar'}));
 fireEvent.click(await screen.findByRole('button',{name:'Guardar receta'}));
 await waitFor(()=>expect(create).toHaveBeenCalledTimes(1));
 expect(create.mock.calls[0][0].ingredients.map(item=>item.food_id)).toEqual(['pan']);
 await waitFor(()=>expect(router.push).toHaveBeenCalledWith('/app/nutricion/recetas/r9'));
 cleanup();
 create.mockReset().mockRejectedValue(new NutritionError('invalid_ingredients',422,['ingredients']));
 vi.spyOn(nutrition,'foods').mockResolvedValue([manualFood as never]);
 render(<RecipeEditor/>);
 await screen.findByLabelText('Nombre');
 expect(screen.queryByText(OFF_RECIPE_NOTE)).toBeNull();
 fireEvent.change(screen.getByLabelText('Nombre'),{target:{value:'Gachas'}});
 fireEvent.click(screen.getByRole('button',{name:'Continuar'}));
 fireEvent.click(await screen.findByRole('button',{name:'Añadir Pan casero'}));
 fireEvent.click(screen.getByRole('button',{name:'Continuar'}));
 fireEvent.click(await screen.findByRole('button',{name:'Guardar receta'}));
 await screen.findByRole('heading',{name:'Ingredientes'}).catch(()=>undefined);
 expect((await screen.findAllByRole('alert')).some(node=>/Revisa los campos marcados/.test(node.textContent||''))).toBe(true);
});
test('ajustes_shows_the_attribution',()=>{
 render(<DataPrivacy/>);
 const text=screen.getByText('Datos de Open Food Facts (ODbL)');
 expect(text.closest('[aria-disabled]')).toBeNull();
 expect(screen.getByRole('link',{name:'Open Food Facts'}).getAttribute('href')).toBe('https://world.openfoodfacts.org');
 expect(screen.getByRole('link',{name:'Licencia ODbL'}).getAttribute('href')).toBe('https://opendatacommons.org/licenses/odbl/1-0/');
 expect(screen.getAllByText('Todavía no disponible')).toHaveLength(4);
});
test('the_search_screens_work_at_every_width_and_theme',()=>{
 const nut=readCss('app/nutrition/nutrition.css'),acc=readCss('app/account/account.css');
 const has=(css:Stylesheet,selector:string,prop:string,value:string)=>css.rules(selector).some(props=>props[prop]===value);
 // The nutrition sheets are the shared Sheet (T05); its surface scrolls within the viewport (finding fitos-web-T05-F90fb6dcb7a164735b5997d31bfcfbe69).
 const ui=readCss('app/ui/ui.css');
 for(const name of ['EntrySheet.tsx','RecipeLogSheet.tsx','ScanSheet.tsx'])expect(readSource(`app/nutrition/${name}`).elementsNamed('Sheet').length,name).toBe(1);
 expect(ui.rules('.ui-dialog-surface',{media:null})).toContainEqual(expect.objectContaining({'overflow-y':'auto'}));
 for(const media of ['(max-width: 767px)','(min-width: 768px)'])expect(ui.rules('.ui-dialog-surface',{media}).some(props=>/100dvh/.test(props['max-height']??'')),media).toBe(true);
 expect(nut.uses('.nutrition-dialog')).toBe(false);
 expect(has(nut,'.nutrition-attribution a','min-height','44px')).toBe(true);
 // The sources are the shared Tabs (OFF-054), whose track wraps on a narrow screen.
 expect(readSource('app/nutrition/AddFood.tsx').elementsNamed('Tabs')).toHaveLength(1);
 expect(has(ui,'.ui-tabs-list','flex-wrap','wrap')).toBe(true);
 expect(nut.declarations.some(d=>d.prop==='overflow-wrap'&&d.value==='anywhere')).toBe(true);
 expect(acc.rules('.account .account-attribution-links a',{media:null,match:'exact'})).toContainEqual({display:'inline-flex','align-items':'center','min-height':'44px'});
 for(const css of[nut,acc]){expect(css.lengths(['width']).filter(length=>length.unit==='px'&&length.number>=100)).toEqual([]);expect(css.colors('hex')).toEqual([]);}
});

const{JSDOM}=createRequire(import.meta.url)('jsdom') as{JSDOM:new(html:string,options:{runScripts:string})=>{window:Window&typeof globalThis;}};
type Concept={id:string;screen:string;file:string;viewports:number[];themes:string[];states:string[];copy:string;deviations:string[]};
function gate(id:string,screen:string,states:string[],surfaces:Record<string,string[]>){
 const root='docs/design/concepts/10de/';
 const manifest:Concept[]=JSON.parse(readFileSync(root+'manifest.json','utf8'));
 const item=manifest.find(entry=>entry.id===id)!;
 expect(item.screen).toBe(screen);expect(item.viewports).toEqual([390,1280]);expect(item.themes).toEqual(['light','dark']);expect(item.states).toEqual(states);expect(item.copy).toBe('es');
 expect(item.deviations.every(entry=>entry.includes('DESIGN.md'))).toBe(true);
 expect(item.deviations.some(entry=>/aceptado por Igor el 2026-12-11/.test(entry))).toBe(true);
 expect(item.deviations.some(entry=>entry.includes('PENDIENTE'))).toBe(false);
 const html=readFileSync(root+item.file,'utf8');
 expect(html).toContain('lang="es"');expect(html).toContain('../../../../app/design/tokens.css');expect(html).toContain('../../../../app/design/scale.css');
 expect(colorLiterals(html,'hex')).toEqual([]);expect(colorLiterals(html,'rgb','hsl')).toEqual([]);
 const dom=new JSDOM(html,{runScripts:'dangerously'}),doc=dom.window.document;
 expect(doc.querySelector('[aria-label="Navegación lateral"]')).not.toBeNull();expect(doc.querySelector('[aria-label="Navegación inferior"]')).not.toBeNull();expect(doc.querySelector('header [aria-label="Comunidad"]')).toBeNull();
 const seen=new Set<string>();
 for(const state of states){
  const panels=[...doc.querySelectorAll<HTMLElement>(`[data-state="${state}"]`)];expect(panels.length).toBe(1);
  const text=panels[0].textContent!.replace(/\s+/g,' ').trim();expect(text.length).toBeGreaterThan(80);expect(seen.has(text)).toBe(false);seen.add(text);
  const labels=[...panels[0].querySelectorAll('[aria-label]')].map(node=>node.getAttribute('aria-label')).join(' ');
  for(const literal of surfaces[state]??[])expect(`${text} ${labels}`,`${state}: ${literal}`).toContain(literal);
 }
 expect(Object.keys(surfaces).every(key=>states.includes(key))).toBe(true);
 const visible=()=>[...doc.querySelectorAll<HTMLElement>('[data-state]')].filter(panel=>!panel.hidden);
 expect(visible()).toHaveLength(1);
 for(const state of states){doc.querySelector<HTMLButtonElement>(`[data-select-state="${state}"]`)!.click();expect(visible()).toHaveLength(1);expect(visible()[0].dataset.state).toBe(state);}
 doc.querySelector<HTMLButtonElement>('[data-theme="dark"]')!.click();expect(doc.documentElement.className).toBe('dark');
 for(const dialog of doc.querySelectorAll('[role="dialog"]'))expect(dialog.getAttribute('aria-label')).toBeTruthy();
 dom.window.close();
 return doc;
}
test('the_search_screens_have_an_accepted_concept',()=>{
 gate('concept-01','busqueda-off',['empty','loading','error','unavailable','saved'],{
  empty:['Origen del alimento','Mis alimentos','Open Food Facts','Buscar por nombre o marca','Buscar','Código de barras','Buscar código','Escanear código','solo está disponible en móviles y tablets','Sin resultados','Revisa la ortografía, prueba con el código de barras o crea un alimento manual.','No hemos encontrado ese código','Crear alimento manual','Escribe entre 2 y 100 caracteres','Escribe 8, 12, 13 o 14 dígitos'],
  loading:['Buscando en Open Food Facts…'],
  error:['No se ha podido consultar Open Food Facts. Inténtalo de nuevo.','Reintentar','Copia del producto','Revisa el nombre','Revisa este valor','No se ha podido guardar la copia. Inténtalo de nuevo.','No se ha podido guardar el producto. Inténtalo de nuevo.','No hemos encontrado ese producto','Esa copia ya no existe. Puedes guardar el producto de nuevo.'],
  unavailable:['Open Food Facts no está disponible ahora. Tus alimentos siguen funcionando.','Reintentar','Puedes reintentar en 30 s','Open Food Facts no está disponible ahora. Inténtalo de nuevo en unos segundos.'],
  saved:['Ver producto','Ver más','Datos incompletos: falta','Los datos no cuadran','Datos de Open Food Facts (ODbL)','Ver en Open Food Facts','Guardar y añadir al día','Corregir y guardar','Completar y guardar','Falta este valor','Guardar copia','Copia guardada','Añadir al día','Ver mi copia','Datos y privacidad','Licencia ODbL'],
 });
});
test('the_scan_screens_have_an_accepted_concept',()=>{
 gate('concept-02','escaneo-codigo',['permission','scanning','unreadable','unsupported','denied','loading','error','unavailable','saved'],{
  permission:['Escanear código de barras','Escribir código','Buscar código','Cerrar','permiso para usar la cámara','solo se envían los dígitos'],
  scanning:['Escanear código de barras','Vista previa de la cámara','Apunta la cámara al código de barras','Escribir código','Buscar código','Cerrar','Escribe 8, 12, 13 o 14 dígitos'],
  unreadable:['No se puede leer el código. Prueba con más luz o escríbelo.','Escribir código','Buscar código'],
  unsupported:['El escaneo con cámara solo está disponible en móviles y tablets. Escribe el código.','La cámara solo está disponible en una página segura (HTTPS). Escribe el código.','Este navegador no puede leer códigos con la cámara. Escribe el código.','Este dispositivo no tiene cámara. Escribe el código.','Código de barras','Buscar código'],
  denied:['No tenemos permiso para usar la cámara. Escribe el código.','No encontramos ninguna cámara. Escribe el código.','No se ha podido abrir la cámara. Escribe el código.','Código de barras','Buscar código'],
  loading:['Buscando en Open Food Facts…'],
  error:['No se ha podido consultar Open Food Facts','Reintentar','No hemos encontrado ese código'],
  unavailable:['Open Food Facts no está disponible ahora','Puedes reintentar en 30 s'],
  saved:['Datos de Open Food Facts (ODbL)','Guardar y añadir al día','Código leído'],
 });
});

test('the_open_food_facts_copy_shows_rounded_values',async()=>{
 const raw=product({protein:6.300000190734863,carbs:58.74,fat:7.04,kcal:372,fiber:null,serving_size:null}) as never;
 const save=vi.spyOn(off,'saveCopy').mockResolvedValue({id:'f1'} as never);
 render(<OffCopyForm product={raw} onSaved={vi.fn()} onExists={vi.fn()} onBack={vi.fn()}/>);
 expect((screen.getByLabelText(/Proteína por 100/) as HTMLInputElement).value).toBe('6,3');
 expect((screen.getByLabelText(/Carbohidratos por 100/) as HTMLInputElement).value).toBe('58,7');
 expect((screen.getByLabelText(/Grasa por 100/) as HTMLInputElement).value).toBe('7');
 expect((screen.getByLabelText(/kcal por 100/) as HTMLInputElement).value).toBe('372');
 fireEvent.click(screen.getByRole('button',{name:'Guardar copia'}));
 await waitFor(()=>expect(save).toHaveBeenCalled());
 expect(save.mock.calls[0][1]).toMatchObject({protein:6.3,carbs:58.7,fat:7});
});

// nature-overhaul T08: the sources as tabs, the ways to log as one segmented control (OFF-054)
// and the states of the scanner sheet (OFF-055).
test('the_sources_are_tabs_and_the_ways_to_log_a_segmented_control',async()=>{
 render(<AddFood selectedDate="2026-12-01"/>);
 const mine=await screen.findByRole('tab',{name:'Mis alimentos'}),openFoodFacts=screen.getByRole('tab',{name:'Open Food Facts'});
 const panelOf=(tab:HTMLElement)=>{const panel=document.getElementById(tab.getAttribute('aria-controls')??'')!;expect(panel.getAttribute('role')).toBe('tabpanel');expect(panel.getAttribute('aria-labelledby')).toBe(tab.id);return panel;};
 const expectSelected=(selected:HTMLElement,other:HTMLElement,field:string)=>{
  expect(selected.getAttribute('aria-selected')).toBe('true');expect(other.getAttribute('aria-selected')).toBe('false');
  expect(selected.tabIndex).toBe(0);expect(other.tabIndex).toBe(-1);expect(document.activeElement).toBe(selected);
  expect(screen.getAllByRole('tab').filter(tab=>tab.tabIndex===0)).toEqual([selected]);
  expect(panelOf(selected).hidden).toBe(false);expect(panelOf(other).hidden).toBe(true);
  expect(within(panelOf(selected)).getByLabelText(field)).toBeTruthy();
 };
 expect(mine.id).not.toBe(openFoodFacts.id);expect(panelOf(mine)).not.toBe(panelOf(openFoodFacts));
 mine.focus();expect(document.activeElement).toBe(mine);
 fireEvent.keyDown(mine,{key:'ArrowRight'});expectSelected(openFoodFacts,mine,'Buscar por nombre o marca');
 fireEvent.keyDown(openFoodFacts,{key:'ArrowLeft'});expectSelected(mine,openFoodFacts,'Buscar alimento');
 const ways=screen.getByRole('group',{name:'Modo de registro'}),options=within(ways).getAllByRole('button');
 expect(options.map(option=>option.textContent)).toEqual(['Buscar alimento','Crear alimento manual','Entrada rápida']);
 expect(options.map(option=>option.getAttribute('aria-pressed'))).toEqual(['true','false','false']);
 fireEvent.click(within(ways).getByRole('button',{name:'Entrada rápida'}));
 expect(within(ways).getAllByRole('button').map(option=>option.getAttribute('aria-pressed'))).toEqual(['false','false','true']);
 expect(screen.getByRole('heading',{name:'Entrada rápida'})).toBeTruthy();expect(screen.getByRole('button',{name:'Registrar entrada rápida'})).toBeTruthy();
 expect(within(ways).getAllByRole('button').every(option=>!/primary/.test(option.className))).toBe(true);
 // No rule of the screen paints a button primary by its position.
 const positional=readCss('app/nutrition/nutrition.css').list.filter(rule=>rule.selectors.some(selector=>/:(first-child|last-child|nth-|first-of-type|last-of-type)/.test(selector)));
 expect(positional.filter(rule=>rule.declarations.some(({value})=>/--action-primary|--shadow-halo/.test(value)))).toEqual([]);
});
test('the_scanner_sheet_shows_its_states',async()=>{
 // A camera that takes a moment to start.
 const phone=rig();
 let started!:()=>void;
 phone.getUserMedia.mockImplementationOnce(()=>new Promise(done=>{started=()=>done({getTracks:()=>phone.tracks} as never);}));
 await openScan();await tap();
 const sheet=screen.getByRole('dialog',{name:'Escanear código de barras'});
 expect(within(sheet).getByRole('status').textContent).toBeTruthy();
 expect(sheet.querySelector('.nutrition-scan-reticle')).toBeNull();
 await act(async()=>{started();});await flush();
 expect(within(sheet).queryByRole('status')).toBeNull();
 const reticle=sheet.querySelector<HTMLElement>('.nutrition-scan-reticle')!,video=sheet.querySelector('video')!;
 expect(reticle).toBeTruthy();expect(reticle.getAttribute('aria-hidden')).toBe('true');expect(reticle.parentElement).toBe(video.parentElement);
 const css=readCss('app/nutrition/nutrition.css');
 expect(css.rules('.nutrition-scan-frame')).toContainEqual(expect.objectContaining({position:'relative'}));
 expect(css.rules('.nutrition-scan-reticle')).toContainEqual(expect.objectContaining({position:'absolute'}));
 await flush(250);const reads=phone.detect.mock.calls.length;expect(reads).toBeGreaterThan(0);
 fireEvent.click(sheet);await flush();
 expect(screen.queryByRole('dialog')).toBeNull();
 phone.tracks.forEach(track=>expect(track.stop).toHaveBeenCalled());
 await flush(1000);expect(phone.detect.mock.calls.length).toBe(reads);
 cleanup();while(restore.length)restore.pop()!();
 // A camera that fails.
 const failing=rig();failing.getUserMedia.mockRejectedValueOnce(Object.assign(new Error('failed'),{name:'NotReadableError'}));
 await openScan();await tap();await flush();
 const failed=screen.getByRole('dialog',{name:'Escanear código de barras'});
 expect(within(failed).getByRole('alert').textContent).toBe('No se ha podido abrir la cámara. Escribe el código.');
 expect(failed.querySelector('video')).toBeNull();
 expect(document.activeElement).toBe(within(failed).getByLabelText('Escribir código'));
 fireEvent.click(failed);await flush();
 expect(screen.queryByRole('dialog')).toBeNull();
});
