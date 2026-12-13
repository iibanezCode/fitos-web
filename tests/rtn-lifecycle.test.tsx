const nav=vi.hoisted(()=>({push:vi.fn()}));
vi.mock('next/navigation',()=>({useRouter:()=>({push:nav.push})}));
import {injectStyles,readCss} from './style-helper';
import React from 'react';
import {afterEach,beforeEach,expect,test,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {routines,RoutineError} from '../app/routines/api';
import {sessions,SessionConflictError} from '../app/sessions/api';
import {RoutineDetail} from '../app/routines/RoutineDetail';
import {RoutineEditor} from '../app/routines/RoutineEditor';
import {RoutineList} from '../app/routines/RoutineList';
import {RoutineDeleteDialog} from '../app/routines/RoutineDeleteDialog';
import {ArchivedRoutines} from '../app/routines/ArchivedRoutines';
import Detail from '../app/app/entreno/rutinas/[id]/page';
const exercises=[{exercise_id:'a',name:'Press banca',target_sets:3,target_reps:8}];
const active={id:'r',name:'Fuerza',archived:false,exercises};
const archived={...active,archived:true};
const ARCHIVED='Esta rutina está archivada. Restáurala para editarla o empezarla.';
beforeEach(()=>{nav.push.mockClear();});
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();});
const detail=async(routine=active,props:{duplicated?:boolean}={})=>{vi.spyOn(routines,'get').mockResolvedValue(routine);vi.spyOn(sessions,'draft').mockResolvedValue(null);const view=render(<RoutineDetail id="r" {...props}/>);await screen.findByRole('heading',{level:1,name:routine.name});return view;};
const click=(name:string|RegExp)=>fireEvent.click(screen.getByRole('button',{name}));
const buttons=()=>screen.queryAllByRole('button').map(b=>b.textContent);
const deferred=<T,>()=>{let resolve!:(v:T)=>void,reject!:(e:unknown)=>void;const promise=new Promise<T>((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};

test('the_detail_offers_the_actions_of_the_routine_state',async()=>{
 const remove=vi.spyOn(routines,'remove').mockResolvedValue(undefined);const archive=vi.spyOn(routines,'archive').mockResolvedValue(archived);
 await detail();
 expect(screen.getByRole('button',{name:'Editar'}).closest('[role="group"]')).toBe(screen.getByRole('button',{name:/Empezar/}).closest('[role="group"]'));fireEvent.click(screen.getByRole('button',{name:'Editar'}));expect(nav.push).toHaveBeenCalledWith('/app/entreno/rutinas/r/editar');
 expect(screen.queryByRole('link',{name:/← Rutinas/})).toBeNull();
 expect(buttons()).toEqual(['Empezar','Editar','Duplicar','Archivar','Eliminar']);
 expect(screen.queryByText('Archivada')).toBeNull();
 click('Archivar');await screen.findByText('Rutina archivada');
 expect(archive).toHaveBeenCalledWith('r');expect(screen.queryByRole('alertdialog')).toBeNull();
 cleanup();
 await detail(archived);
 expect(buttons()).toEqual(['Restaurar','Duplicar','Eliminar']);
 expect(screen.queryByRole('button',{name:'Editar'})).toBeNull();expect(screen.queryByRole('button',{name:/empezar/i})).toBeNull();expect(screen.getByText('Archivada')).toBeTruthy();
 cleanup();
 await detail();
 click('Eliminar');
 const dialog=screen.getByRole('alertdialog');
 expect(within(dialog).getByRole('heading',{name:'¿Eliminar «Fuerza»?'})).toBeTruthy();
 expect(dialog.textContent).toContain('La rutina se eliminará definitivamente y no podrás recuperarla. Las sesiones pasadas hechas con ella se conservan en tu historial.');
 expect(document.activeElement).toBe(within(dialog).getByRole('button',{name:'Cancelar'}));
 expect(remove).not.toHaveBeenCalled();
 within(dialog).getByRole('button',{name:'Eliminar rutina'}).focus();fireEvent.keyDown(dialog,{key:'Tab'});expect(document.activeElement).toBe(within(dialog).getByRole('button',{name:'Cancelar'}));
 fireEvent.keyDown(dialog,{key:'Tab',shiftKey:true});expect(document.activeElement).toBe(within(dialog).getByRole('button',{name:'Eliminar rutina'}));
 within(dialog).getByRole('button',{name:'Cancelar'}).focus();
 fireEvent.click(within(dialog).getByRole('button',{name:'Cancelar'}));
 expect(screen.queryByRole('alertdialog')).toBeNull();expect(remove).not.toHaveBeenCalled();expect(document.activeElement).toBe(screen.getByRole('button',{name:'Eliminar'}));
 click('Eliminar');fireEvent.keyDown(screen.getByRole('alertdialog'),{key:'Escape'});
 expect(screen.queryByRole('alertdialog')).toBeNull();expect(remove).not.toHaveBeenCalled();
});

test('archiving_and_restoring_switch_the_detail_state',async()=>{
 vi.spyOn(routines,'archive').mockResolvedValue({id:'r',name:'Fuerza',archived:true,exercises:[]});vi.spyOn(routines,'restore').mockResolvedValue({id:'r',name:'Fuerza',archived:false,exercises:[]});
 await detail();
 click('Archivar');expect((await screen.findByRole('status')).textContent).toBe('Rutina archivada');
 expect(buttons()).toEqual(['Restaurar','Duplicar','Eliminar']);expect(screen.queryByRole('button',{name:'Editar'})).toBeNull();
 expect(screen.getByText('Press banca')).toBeTruthy();
 click('Restaurar');await waitFor(()=>expect(screen.getByRole('status').textContent).toBe('Rutina restaurada'));
 expect(buttons()).toEqual(['Empezar','Editar','Duplicar','Archivar','Eliminar']);expect(screen.getByRole('button',{name:'Editar'})).toBeTruthy();expect(screen.getByText('Press banca')).toBeTruthy();
 expect(nav.push).not.toHaveBeenCalled();
});

test('duplicating_calls_the_api_and_opens_the_copy',async()=>{
 const pending=deferred<typeof active>();const duplicate=vi.spyOn(routines,'duplicate').mockReturnValue(pending.promise);
 await detail();
 click('Duplicar');fireEvent.click(screen.getByRole('button',{name:'Duplicar'}));
 expect(duplicate).toHaveBeenCalledTimes(1);expect(duplicate).toHaveBeenCalledWith('r');
 expect(screen.getByRole('button',{name:'Archivar'}).hasAttribute('disabled')).toBe(true);expect(screen.getByRole('button',{name:'Empezar rutina Fuerza'}).hasAttribute('disabled')).toBe(true);
 pending.resolve({id:'c/1',name:'Fuerza (copia)',archived:false,exercises});
 await waitFor(()=>expect(nav.push).toHaveBeenCalledWith('/app/entreno/rutinas/c%2F1?duplicada=1'));
 expect(nav.push).toHaveBeenCalledTimes(1);
 cleanup();
 duplicate.mockRejectedValueOnce(new RoutineError('network_error')).mockResolvedValueOnce({id:'c2',name:'x',exercises:[]});
 nav.push.mockClear();await detail();
 click('Duplicar');const alert=await screen.findByRole('alert');
 expect(within(alert).getByRole('heading',{name:'No se ha podido duplicar la rutina'})).toBeTruthy();expect(alert.textContent).toContain('Comprueba tu conexión e inténtalo de nuevo.');expect(nav.push).not.toHaveBeenCalled();
 fireEvent.click(within(alert).getByRole('button',{name:'Reintentar'}));
 await waitFor(()=>expect(nav.push).toHaveBeenCalledWith('/app/entreno/rutinas/c2?duplicada=1'));
 cleanup();
 duplicate.mockResolvedValueOnce({name:'sin id',exercises:[]});nav.push.mockClear();await detail();
 click('Duplicar');expect((await screen.findByRole('alert')).textContent).toContain('No se ha podido completar la solicitud');expect(nav.push).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Cerrar'}));expect(screen.queryByRole('alert')).toBeNull();
});

test('deleting_calls_the_api_and_returns_to_the_list',async()=>{
 const remove=vi.spyOn(routines,'remove').mockResolvedValue(undefined);
 await detail();
 click('Eliminar');fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Eliminar rutina'}));
 await waitFor(()=>expect(nav.push).toHaveBeenCalledWith('/app/entreno?segmento=rutinas'));
 expect(remove).toHaveBeenCalledTimes(1);expect(remove).toHaveBeenCalledWith('r');expect(screen.queryByRole('alertdialog')).toBeNull();
 cleanup();nav.push.mockClear();
 remove.mockRejectedValueOnce(new RoutineError('not_found',404));await detail();
 click('Eliminar');fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Eliminar rutina'}));
 const notFound=await screen.findByRole('alert');expect(notFound.textContent).toContain('Rutina no encontrada');expect(within(notFound).queryByRole('button',{name:'Reintentar'})).toBeNull();expect(within(notFound).queryByRole('link')).toBeNull();
 expect(nav.push).not.toHaveBeenCalled();expect(screen.getByRole('heading',{level:1,name:'Fuerza'})).toBeTruthy();
 cleanup();
 remove.mockRejectedValueOnce(new RoutineError('unexpected_error',500));await detail();
 click('Eliminar');fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Eliminar rutina'}));
 const failed=await screen.findByRole('alert');expect(failed.textContent).toContain('No se ha podido eliminar la rutina');expect(nav.push).not.toHaveBeenCalled();expect(screen.getByRole('heading',{level:1,name:'Fuerza'})).toBeTruthy();
});

test('the_detail_page_reads_the_duplicated_notice_from_the_url',async()=>{
 vi.spyOn(routines,'get').mockResolvedValue({id:'c',name:'Fuerza (copia)',archived:false,exercises});
 for(const [query,shown] of [[{duplicada:'1'},true],[{},false]] as const){
  const element=await Detail({params:Promise.resolve({id:'c'}),searchParams:Promise.resolve(query)});
  render(element);await screen.findByRole('heading',{level:1,name:'Fuerza (copia)'});
  if(shown)expect(screen.getByRole('status').textContent).toBe('Rutina duplicada. Ahora estás viendo «Fuerza (copia)».');else expect(screen.queryByRole('status')).toBeNull();
  cleanup();
 }
});

test('an_archived_routine_error_is_shown_without_changes',async()=>{
 document.cookie='fitos_csrf=csrf';
 // editor: PUT answers 409 routine_archived
 const fetcher=vi.fn().mockImplementation(async(url:string,options:{method?:string})=>{
  if(url==='/api/routines/r'&&(options.method??'GET')==='GET')return new Response(JSON.stringify({routine:active}));
  if(url==='/api/routines/r'&&options.method==='PUT')return new Response(JSON.stringify({error:{code:'routine_archived'}}),{status:409});
  if(url==='/api/sessions/draft'&&(options.method??'GET')==='GET')return new Response(null,{status:204});
  if(url==='/api/sessions/draft'&&options.method==='POST')return new Response(JSON.stringify({error:{code:'routine_archived'}}),{status:409});
  if(url==='/api/sessions/draft'&&options.method==='DELETE')return new Response(null,{status:204});
  return new Response(null,{status:500});
 });
 vi.stubGlobal('fetch',fetcher);
 render(<RoutineEditor id="r"/>);
 await screen.findByLabelText('Nombre de la rutina');
 fireEvent.click(screen.getByRole('button',{name:'Continuar a objetivos'}));fireEvent.click(screen.getByRole('button',{name:'Continuar a revisar'}));fireEvent.click(screen.getByRole('button',{name:'Guardar rutina'}));
 expect((await screen.findByRole('alert')).textContent).toContain(ARCHIVED);
 expect(fetcher.mock.calls.filter(c=>c[1]?.method==='PUT')).toHaveLength(1);expect(nav.push).not.toHaveBeenCalled();
 cleanup();
 // detail: Empezar answers 409 routine_archived and no draft sheet is opened
 await detail();
 click('Empezar rutina Fuerza');
 expect((await screen.findByRole('alert')).textContent).toBe(ARCHIVED);
 expect(screen.queryByRole('dialog')).toBeNull();expect(nav.push).not.toHaveBeenCalled();expect(buttons()).toContain('Archivar');
 expect(fetcher.mock.calls.filter(c=>c[0]==='/api/sessions/draft'&&c[1]?.method==='POST')).toHaveLength(1);
 cleanup();
 // editor: an archived routine shows the message and a link instead of the form
 vi.restoreAllMocks();vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({routine:archived}))));
 render(<RoutineEditor id="r"/>);
 expect((await screen.findByRole('alert')).textContent).toContain(ARCHIVED);
 expect(screen.queryByLabelText('Nombre de la rutina')).toBeNull();expect(screen.getByRole('link',{name:'Ver rutina'}).getAttribute('href')).toBe('/app/entreno/rutinas/r');
 cleanup();vi.unstubAllGlobals();
 // draft already present: discarding it and then hitting 409 closes the sheet and shows the message
 vi.spyOn(routines,'get').mockResolvedValue(active);
 const draft={version:1,started_at:'2026-12-01T10:00:00Z',routine_name:'Otra',exercises:[]};
 vi.spyOn(sessions,'draft').mockResolvedValue(draft);vi.spyOn(sessions,'discard').mockResolvedValue(undefined as never);vi.spyOn(sessions,'start').mockRejectedValue(new SessionConflictError('routine_archived',null));
 render(<RoutineDetail id="r"/>);await screen.findByRole('heading',{level:1,name:'Fuerza'});
 click('Empezar rutina Fuerza');await screen.findByRole('dialog');
 click('Descartar y empezar');click('Confirmar descarte y empezar');
 await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
 expect(screen.getByRole('alert').textContent).toBe(ARCHIVED);expect(nav.push).not.toHaveBeenCalled();
 cleanup();
 // 401, 404 and network failures of an action keep the state
 const archive=vi.spyOn(routines,'archive');
 for(const [error,text,retry] of [[new RoutineError('unauthorized',401),'Tu sesión ha caducado',false],[new RoutineError('not_found',404),'Rutina no encontrada',false],[new RoutineError('routine_archived',409),ARCHIVED,false],[new RoutineError('network_error'),'Comprueba tu conexión e inténtalo de nuevo.',true]] as const){
  archive.mockRejectedValueOnce(error);await detail();click('Archivar');
  const alert=await screen.findByRole('alert');
  expect(within(alert).getByRole('heading',{name:'No se ha podido archivar la rutina'})).toBeTruthy();expect(alert.textContent).toContain(text);
  expect(!!within(alert).queryByRole('button',{name:'Reintentar'})).toBe(retry);expect(within(alert).queryByRole('link')).toBeNull();
  expect(buttons()).toEqual([...(retry?['Reintentar']:[]),'Cerrar','Empezar','Editar','Duplicar','Archivar','Eliminar']);
  expect(screen.queryByText('Rutina archivada')).toBeNull();expect(screen.getByRole('button',{name:'Editar'})).toBeTruthy();
  cleanup();
 }
});

const summary=(id:string,name:string)=>({id,name,exercise_count:2,last_performed_at:null});
const archivedLink=()=>screen.queryByRole('link',{name:'Rutinas archivadas'});
test('archived_routines_have_their_own_view',async()=>{
 const stored=[{...summary('a','Activa'),archived:false},{...summary('b','Vieja'),archived:true}];
 const list=vi.spyOn(routines,'list').mockImplementation(async(wanted=false)=>stored.filter(r=>r.archived===wanted));
 render(<RoutineList/>);
 await screen.findByText('Activa');expect(screen.queryByText('Vieja')).toBeNull();
 const link=archivedLink()!;expect(link.getAttribute('href')).toBe('/app/entreno/rutinas/archivadas');
 expect(screen.getAllByRole('listitem').at(-1)!.contains(link)).toBe(false);
 expect(link.compareDocumentPosition(screen.getByRole('list'))&Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
 expect(list).toHaveBeenCalledWith();
 expect(screen.queryByRole('button',{name:/duplicar|archivar|eliminar|restaurar/i})).toBeNull();expect(document.querySelector('[aria-haspopup]')).toBeNull();
 cleanup();
 list.mockResolvedValue([]);render(<RoutineList/>);await screen.findByText('Crea tu primera rutina');expect(archivedLink()).toBeTruthy();cleanup();
 list.mockImplementation(()=>new Promise(()=>{}));render(<RoutineList/>);expect(archivedLink()).toBeNull();cleanup();
 list.mockRejectedValue(new RoutineError('unexpected_error',500));render(<RoutineList/>);await screen.findByRole('alert');expect(archivedLink()).toBeNull();cleanup();
 list.mockImplementation(async(wanted=false)=>stored.filter(r=>r.archived===wanted));
 render(<ArchivedRoutines/>);
 await screen.findByText('Vieja');expect(list).toHaveBeenLastCalledWith(true);expect(screen.queryByText('Activa')).toBeNull();
 expect(screen.getByRole('heading',{level:1,name:'Rutinas archivadas'})).toBeTruthy();expect(screen.getByText('Archivada')).toBeTruthy();
 expect(screen.queryByRole('link',{name:/← Rutinas/})).toBeNull();
 expect(screen.getByRole('link',{name:'Ver rutina Vieja'}).getAttribute('href')).toBe('/app/entreno/rutinas/b');
 expect(screen.queryByRole('button')).toBeNull();expect(document.querySelector('[aria-haspopup]')).toBeNull();
 cleanup();
 // restoring from the detail moves the routine back to the list
 vi.spyOn(routines,'get').mockResolvedValue({id:'b',name:'Vieja',archived:true,exercises});
 vi.spyOn(routines,'restore').mockImplementation(async()=>{stored[1].archived=false;return {id:'b',name:'Vieja',archived:false,exercises};});
 render(<RoutineDetail id="b"/>);await screen.findByRole('heading',{level:1,name:'Vieja'});click('Restaurar');await screen.findByText('Rutina restaurada');cleanup();
 render(<ArchivedRoutines/>);await screen.findByText('No tienes rutinas archivadas');expect(screen.queryByText('Vieja')).toBeNull();cleanup();
 render(<RoutineList/>);await screen.findByText('Vieja');expect(screen.getByText('Activa')).toBeTruthy();
});

test('the_archived_view_handles_empty_loading_error_and_expired_states',async()=>{
 const list=vi.spyOn(routines,'list').mockImplementation(()=>new Promise(()=>{}));
 render(<ArchivedRoutines/>);expect(screen.getByRole('status').textContent).toContain('Cargando tus rutinas archivadas');expect(screen.queryByRole('link',{name:/← Rutinas/})).toBeNull();cleanup();
 list.mockResolvedValue([]);render(<ArchivedRoutines/>);expect(await screen.findByRole('heading',{name:'No tienes rutinas archivadas'})).toBeTruthy();cleanup();
 list.mockRejectedValueOnce(new RoutineError('network_error')).mockResolvedValueOnce([summary('b','Vieja')]);render(<ArchivedRoutines/>);
 expect((await screen.findByRole('alert')).textContent).toContain('No se han podido cargar tus rutinas');
 fireEvent.click(screen.getByRole('button',{name:'Volver a cargar'}));await screen.findByText('Vieja');expect(screen.queryByRole('alert')).toBeNull();cleanup();
 list.mockRejectedValue(new RoutineError('expired',401));render(<ArchivedRoutines/>);
 expect((await screen.findByRole('alert')).textContent).toContain('Tu sesión ha caducado');expect(screen.getByRole('link',{name:'Iniciar sesión'}).getAttribute('href')).toBe('/login');expect(screen.queryByRole('button',{name:'Volver a cargar'})).toBeNull();
});

const luminance=(color:string)=>{const [r,g,b]=(color.startsWith('#')?[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)):color.match(/\d+/g)!.slice(0,3).map(Number)).map(v=>{const c=v/255;return c<=0.03928?c/12.92:((c+0.055)/1.055)**2.4;});return 0.2126*r+0.7152*g+0.0722*b;};
const contrast=(a:string,b:string)=>{const [x,y]=[luminance(a),luminance(b)].sort((m,n)=>n-m);return (x+0.05)/(y+0.05);};
test('the_delete_confirm_button_text_is_legible_in_both_themes',()=>{
 // Finding F90fb: the confirmation is the shared ConfirmDialog; its danger button is transparent, so its
 // text is read against the dialog surface behind it.
 const style=injectStyles('app/design/tokens.css','app/ui/ui.css');
 for(const theme of ['light','dark']){
  document.documentElement.className=theme;
  render(<section className="routines"><RoutineDeleteDialog name="Fuerza" restoreFocusTo={null} onConfirm={()=>{}} onCancel={()=>{}}/></section>);
  const button=screen.getByRole('button',{name:'Eliminar rutina'});
  const {color,backgroundColor}=getComputedStyle(button);
  expect(color).not.toBe(backgroundColor);
  expect(['transparent','rgba(0, 0, 0, 0)']).toContain(backgroundColor);
  const surface=getComputedStyle(button.closest('.ui-dialog-surface')!).backgroundColor;
  expect(surface).toMatch(/^(#|rgb)/);
  expect(contrast(color,surface)).toBeGreaterThanOrEqual(4.5);
  cleanup();
 }
 style.remove();document.documentElement.className='';
});

test('the_lifecycle_actions_keep_their_spacing_and_style',async()=>{
 await detail(archived);
 const header=screen.getByRole('heading',{level:1}).closest('header')!;
 const group=screen.getByRole('group',{name:'Acciones de la rutina archivada'});
 expect(header.className).toContain('routine-detail-header');expect(group.className).toContain('routine-detail-actions');
 expect(header.contains(screen.getByText('Archivada'))).toBe(true);expect(header.contains(screen.getByRole('button',{name:'Restaurar'}))).toBe(false);expect(group.contains(screen.getByRole('button',{name:'Restaurar'}))).toBe(true);
 cleanup();
 await detail();
 const edit=screen.getByRole('button',{name:'Editar'}),start=screen.getByRole('button',{name:/Empezar/});
 expect(edit.tagName).toBe('BUTTON');expect(screen.queryByRole('link',{name:'Editar'})).toBeNull();
 expect(edit.closest('[role="group"]')).toBe(start.closest('[role="group"]'));
 expect(edit.className).toBe(screen.getByRole('button',{name:'Duplicar'}).className);
 const css=readCss('app/routines/routines.css');
 expect(css.rules('.routines .routine-detail-header')).toContainEqual(expect.objectContaining({'margin-bottom':'1rem'}));
 expect(css.rules('.routines .routine-detail-actions')).toContainEqual(expect.objectContaining({'margin-block':'1rem'}));
 expect(css.rules('.routines .routine-detail-header .routine-badge')).toContainEqual(expect.objectContaining({'margin-inline-end':expect.any(String)}));
});
