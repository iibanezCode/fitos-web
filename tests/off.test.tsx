import{act,cleanup,fireEvent,render,screen,waitFor,within}from'@testing-library/react';import{readFileSync}from'node:fs';import{afterEach,beforeEach,expect,test,vi}from'vitest';
import{AddFood}from'../app/nutrition/AddFood';import{nutrition}from'../app/nutrition/api';import{off}from'../app/nutrition/off';
const router=vi.hoisted(()=>({push:vi.fn()}));vi.mock('next/navigation',()=>({useRouter:()=>router}));vi.mock('../app/account/ProfileProvider',()=>({useProfile:()=>({status:'ready',profile:{timezone:'Europe/Madrid'}})}));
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
 expect(readFileSync('contracts.lock','utf8')).toContain('4fa861d6146c2bf0a74ab11de914810007ccd8c4');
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
