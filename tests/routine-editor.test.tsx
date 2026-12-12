import {afterEach,expect,test,vi} from 'vitest';
import {act,fireEvent,render,screen,waitFor,within,cleanup} from '@testing-library/react';
import {routines,RoutineError} from '../app/routines/api';
import {RoutineEditor} from '../app/routines/RoutineEditor';
import {ExercisePicker} from '../app/routines/ExercisePicker';
import {TopBar} from '../app/shell/TopBar';
import {TabLink} from '../app/shell/TabLink';
import {useTabMemory} from '../app/shell/useTabMemory';
import {reset,target} from '../app/shell/tab-memory';
const push=vi.hoisted(()=>vi.fn());
vi.mock('next/navigation',()=>({usePathname:()=>'/app/entreno/rutinas/r/editar',useSearchParams:()=>new URLSearchParams(),useRouter:()=>({push})}));
function Navigation({logout}:{logout:()=>void}){const navigate=useTabMemory();return <><TabLink id="hoy" active={false} navigate={navigate}>Hoy</TabLink><button onClick={logout}>Cerrar sesión</button></>;}
const item={exercise_id:'a',name:'Press banca',target_sets:3,target_reps:10};
const routine={id:'r',name:'Fuerza',notes:'',exercises:[item]};
afterEach(()=>{vi.restoreAllMocks();push.mockClear();reset();});
async function loaded(){vi.spyOn(routines,'get').mockResolvedValue(routine);render(<RoutineEditor id="r"/>);await screen.findByLabelText('Nombre de la rutina');}
function changeName(){fireEvent.change(screen.getByLabelText('Nombre de la rutina'),{target:{value:'Nueva fuerza'}});}
function review(){fireEvent.click(screen.getByRole('button',{name:'Continuar a objetivos'}));fireEvent.click(screen.getByRole('button',{name:'Continuar a revisar'}));}
async function newRoutine(){vi.spyOn(routines,'exercises').mockResolvedValue([{id:'a',slug:'a',name:'Press banca'}]);render(<RoutineEditor/>);changeName();fireEvent.click(screen.getByRole('button',{name:'Añadir ejercicio'}));fireEvent.click(await screen.findByRole('button',{name:'Press banca'}));review();}
test('picker_searches_the_catalog_and_flags_duplicates',async()=>{
 await loaded();vi.spyOn(routines,'exercises').mockResolvedValue([{id:'a',slug:'a',name:'Press banca'}]);fireEvent.click(screen.getByRole('button',{name:'Añadir ejercicio'}));fireEvent.change(screen.getByLabelText('Buscar ejercicio'),{target:{value:'Préss'}});fireEvent.click(await screen.findByRole('button',{name:'Press banca'}));expect(routines.exercises).toHaveBeenCalledWith('Préss');expect(screen.getAllByText('Repetido')).toHaveLength(2);cleanup();
 let oldResolve!:(value:[])=>void;let newResolve!:(value:{id:string;slug:string;name:string}[])=>void;
 vi.mocked(routines.exercises).mockImplementation(q=>new Promise(resolve=>{if(q==='antigua')oldResolve=resolve;else if(q==='nueva')newResolve=resolve;else resolve([]);}));render(<ExercisePicker onClose={()=>{}} onSelect={()=>{}}/>);
 fireEvent.change(screen.getByLabelText('Buscar ejercicio'),{target:{value:'antigua'}});await waitFor(()=>expect(oldResolve).toBeTypeOf('function'));fireEvent.change(screen.getByLabelText('Buscar ejercicio'),{target:{value:'nueva'}});await waitFor(()=>expect(newResolve).toBeTypeOf('function'));
 await act(async()=>newResolve([{id:'b',slug:'b',name:'Resultado nuevo'}]));await screen.findByRole('button',{name:'Resultado nuevo'});await act(async()=>oldResolve([]));expect(screen.getByRole('button',{name:'Resultado nuevo'})).toBeTruthy();
});
test('leaving_with_unsaved_changes_asks_before_discarding',async()=>{
 await loaded();vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({unread_count:0}))));render(<TopBar pathname="/app/entreno/rutinas/r/editar" focused={false}/>);changeName();fireEvent.click(screen.getByRole('link',{name:'Volver a Rutina'}));expect(screen.getByRole('dialog')).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Seguir editando'}));expect(screen.queryByRole('dialog')).toBeNull();
 const logout=vi.fn();render(<Navigation logout={logout}/>);
 fireEvent.click(screen.getByRole('link',{name:'Hoy'}));expect(push).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'Descartar'}));expect(push).toHaveBeenCalledExactlyOnceWith('/app/hoy',{scroll:false});expect(target('entreno').href).toBe('/app/entreno/rutinas/r/editar');
 fireEvent.click(screen.getByRole('button',{name:'Cerrar sesión'}));expect(logout).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'Descartar'}));expect(logout).toHaveBeenCalledTimes(1);
 const unload=new Event('beforeunload',{cancelable:true});window.dispatchEvent(unload);expect(unload.defaultPrevented).toBe(true);
});
test('validation preserves edits and target state across steps',async()=>{
 render(<RoutineEditor/>);expect((screen.getByRole('button',{name:'Continuar a objetivos'}) as HTMLButtonElement).disabled).toBe(true);expect(screen.getByText('Escribe un nombre para la rutina.')).toBeTruthy();cleanup();await loaded();fireEvent.click(screen.getByRole('button',{name:'Continuar a objetivos'}));fireEvent.change(screen.getByLabelText('Series de Press banca'),{target:{value:'0'}});expect((screen.getByRole('button',{name:'Continuar a revisar'}) as HTMLButtonElement).disabled).toBe(true);fireEvent.change(screen.getByLabelText('Series de Press banca'),{target:{value:'4'}});fireEvent.click(screen.getByRole('button',{name:'Volver a ejercicios'}));review();expect(screen.getByText('4 series · 10 repeticiones')).toBeTruthy();
});
test('failed save keeps form, retries, becomes clean and later updates the created id',async()=>{
 const create=vi.spyOn(routines,'create').mockRejectedValueOnce(new RoutineError('validation',422)).mockResolvedValueOnce(routine);const update=vi.spyOn(routines,'update').mockResolvedValue(routine);await newRoutine();fireEvent.click(screen.getByRole('button',{name:'Guardar rutina'}));await screen.findByRole('alert');expect(screen.getByText(/Comprueba la lista/)).toBeTruthy();expect(screen.getByRole('heading',{name:'Nueva fuerza',level:2})).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Volver a guardar'}));await screen.findByText('Rutina guardada · 1 ejercicios');expect(create).toHaveBeenCalledTimes(2);
 const unload=new Event('beforeunload',{cancelable:true});window.dispatchEvent(unload);expect(unload.defaultPrevented).toBe(false);fireEvent.click(screen.getByRole('button',{name:'Seguir editando'}));changeName();review();fireEvent.click(screen.getByRole('button',{name:'Guardar rutina'}));await waitFor(()=>expect(update).toHaveBeenCalledWith('r',expect.anything()));expect(create).toHaveBeenCalledTimes(2);
});
test('two synchronous save submissions send only one request',async()=>{
 let finish!:(value:typeof routine)=>void;const create=vi.spyOn(routines,'create').mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));await newRoutine();const form=screen.getByRole('button',{name:'Guardar rutina'}).closest('form')!;act(()=>{fireEvent.submit(form);fireEvent.submit(form);});expect(create).toHaveBeenCalledTimes(1);await act(async()=>finish(routine));await screen.findByText('Rutina guardada · 1 ejercicios');
});
test('success without an id offers only a route back to the list',async()=>{
 vi.spyOn(routines,'create').mockResolvedValue({name:'',exercises:[]});await newRoutine();fireEvent.click(screen.getByRole('button',{name:'Guardar rutina'}));const status=await screen.findByText('Rutina guardada · 1 ejercicios');const panel=status.parentElement!;expect(within(panel).queryByRole('button',{name:'Seguir editando'})).toBeNull();expect(within(panel).getByRole('link').getAttribute('href')).toBe('/app/entreno?segmento=rutinas');
});
test('edit loading missing and retry states',async()=>{const get=vi.spyOn(routines,'get').mockRejectedValueOnce(new Error()).mockResolvedValueOnce(routine);render(<RoutineEditor id="r"/>);expect(screen.getByRole('status').textContent).toContain('Cargando');fireEvent.click(await screen.findByRole('button',{name:'Volver a cargar'}));await screen.findByLabelText('Nombre de la rutina');cleanup();get.mockRejectedValue(new RoutineError('not_found',404));render(<RoutineEditor id="r"/>);expect(await screen.findByText('Rutina no encontrada')).toBeTruthy();});
