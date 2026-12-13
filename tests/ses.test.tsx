import React from 'react';
import {readCss} from './style-helper';
import {afterEach, expect, test, vi} from 'vitest';
import {act, cleanup, fireEvent, render, screen, waitFor, within} from '@testing-library/react';
import {sessions, SessionConflictError} from '../app/sessions/api';
import {SessionLogger} from '../app/sessions/SessionLogger';
import {StartFree} from '../app/sessions/StartFree';
import {EntrenoHero} from '../app/sessions/EntrenoHero';
import {FocusedFlowContext} from '../app/shell/Shell';
import NewSession from '../app/app/entreno/sesiones/nueva/page';
import {routines} from '../app/routines/api';
import type {Draft} from '../app/sessions/types';
const {push}=vi.hoisted(()=>({push:vi.fn()}));
vi.mock('next/navigation',()=>({useRouter:()=>({push})}));
const free: Draft={id:'d1',version:1,started_at:'2026-12-11T10:00:00Z',routine_id:null,routine_name:'Entreno 11 dic',free:true,exercises:[]};
const press={exercise_id:'bp',name:'Press banca',sets:[{weight_kg:null,reps:null,completed:false}]};
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();cleanup();push.mockReset();});
async function logger(draft: Draft) {vi.spyOn(sessions,'draft').mockResolvedValue(draft); vi.spyOn(sessions,'lastTime').mockResolvedValue(null); render(<SessionLogger/>); await screen.findByRole('heading',{name:'Registrar sesión'});}
function saveEcho() {return vi.spyOn(sessions,'save').mockImplementation(async(v,exercises,_s,name)=>({...free,version:v+1,exercises,routine_name:name??free.routine_name}));}

test('a_member_starts_a_free_session',async()=>{
 document.cookie='fitos_csrf=csrf';
 const fetchMock=vi.fn().mockResolvedValue(new Response(JSON.stringify({draft:free}),{status:201}));
 vi.stubGlobal('fetch',fetchMock);
 const draft=await sessions.startFree();
 expect(fetchMock.mock.calls[0][0]).toBe('/api/sessions/draft');
 expect(fetchMock.mock.calls[0][1].method).toBe('POST');
 expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({});
 expect(draft).toMatchObject({routine_id:null,free:true,routine_name:'Entreno 11 dic',exercises:[],version:1});
});

test('the_empty_logger_invites_to_add_the_first_exercise',async()=>{
 await logger(free); saveEcho(); vi.spyOn(routines,'exercises').mockResolvedValue([{id:'bp',name:'Press banca'}]);
 expect((screen.getByLabelText('Nombre de la sesión') as HTMLInputElement).value).toBe('Entreno 11 dic');
 expect(screen.getByText('Añade tu primer ejercicio')).toBeTruthy();
 expect((screen.getByRole('button',{name:'Terminar sesión'}) as HTMLButtonElement).disabled).toBe(true);
 fireEvent.click(screen.getByRole('button',{name:'Añadir ejercicio'}));
 expect(await screen.findByRole('dialog')).toBeTruthy();
 fireEvent.click(await screen.findByRole('button',{name:'Press banca'}));
 await waitFor(()=>expect(screen.getAllByRole('group',{name:/^Serie 1 de Press banca/})).toHaveLength(1));
 expect(screen.queryByText('Añade tu primer ejercicio')).toBeNull();
});

test('the_member_renames_the_free_session_from_the_logger',async()=>{
 await logger(free); const save=saveEcho();
 const input=screen.getByLabelText('Nombre de la sesión');
 fireEvent.change(input,{target:{value:'   '}});
 expect(screen.getByText('El nombre debe tener de 1 a 80 caracteres.')).toBeTruthy();
 await act(async()=>{await new Promise(r=>setTimeout(r,20));}); expect(save).not.toHaveBeenCalled();
 fireEvent.change(input,{target:{value:'Pierna en casa'}});
 await waitFor(()=>expect(save).toHaveBeenCalledTimes(1));
 expect(save.mock.calls[0][0]).toBe(1); expect(save.mock.calls[0][3]).toBe('Pierna en casa');
 cleanup(); vi.restoreAllMocks();
 await logger({...free,version:2,routine_name:'Pierna en casa'});
 expect((screen.getByLabelText('Nombre de la sesión') as HTMLInputElement).value).toBe('Pierna en casa');
});

test('the_same_exercise_twice_is_flagged',async()=>{
 await logger({...free,exercises:[press]}); saveEcho(); vi.spyOn(routines,'exercises').mockResolvedValue([{id:'bp',name:'Press banca'}]);
 expect(screen.queryByText('Repetido')).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'Añadir ejercicio'}));
 fireEvent.click(await screen.findByRole('button',{name:'Press banca'}));
 await waitFor(()=>expect(screen.getAllByText('Repetido')).toHaveLength(2));
 expect(screen.getAllByRole('button',{name:'Quitar ejercicio Press banca'})).toHaveLength(2);
});

test('a_free_draft_resumes_after_reloading',async()=>{
 const resumed: Draft={...free,version:5,routine_name:'Pierna en casa',exercises:[{exercise_id:'sq',name:'Sentadilla',sets:[{weight_kg:100,reps:5,completed:true}]},press]};
 vi.spyOn(routines,'list').mockResolvedValue([]);
 vi.spyOn(sessions,'draft').mockResolvedValue(resumed); vi.spyOn(sessions,'lastTime').mockResolvedValue(null);
 const hero=render(<EntrenoHero/>);
 const link=await screen.findByRole('link',{name:'Continuar sesión'});
 expect(link.getAttribute('href')).toBe('/app/entreno/sesiones/nueva'); expect(screen.getByText('Pierna en casa')).toBeTruthy(); expect(screen.getByText('1 series completadas')).toBeTruthy();
 hero.unmount();
 render(<SessionLogger/>); await screen.findByRole('heading',{name:'Registrar sesión'});
 expect((screen.getByLabelText('Nombre de la sesión') as HTMLInputElement).value).toBe('Pierna en casa');
 expect(screen.getByText('Sentadilla')).toBeTruthy(); expect(screen.getByText('Press banca')).toBeTruthy();
 expect((screen.getAllByLabelText('Marcar serie 1 como completada')[0] as HTMLInputElement).checked).toBe(true);
 expect((screen.getAllByLabelText('Peso, kg')[0] as HTMLInputElement).value).toBe('100');
});

test('the_web_asks_what_to_do_with_an_existing_draft',async()=>{
 const other: Draft={...free,version:3,routine_name:'Entreno en otro móvil',exercises:[{exercise_id:'a',name:'Press',sets:[{weight_kg:40,reps:8,completed:true}]}]};
 const get=vi.spyOn(sessions,'draft').mockResolvedValue(null); const start=vi.spyOn(sessions,'startFree').mockResolvedValue(free); const discard=vi.spyOn(sessions,'discard').mockResolvedValue();
 render(<StartFree/>);
 start.mockRejectedValueOnce(new (await import('../app/sessions/api')).SessionConflictError('draft_exists',other));
 fireEvent.click(screen.getByRole('button',{name:'Entreno libre'}));
 await screen.findByRole('dialog',{name:'Ya tienes una sesión en curso'});
 expect(screen.getByText('Entreno en otro móvil')).toBeTruthy();
 for(const name of ['Continuar','Descartar y empezar','Cancelar']) expect(screen.getByRole('button',{name})).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'Descartar y empezar'}));
 expect(discard).not.toHaveBeenCalled(); expect(screen.getByText('Se perderán las series de la sesión en curso')).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'Confirmar descarte y empezar'}));
 await waitFor(()=>expect(push).toHaveBeenCalledWith('/app/entreno/sesiones/nueva'));
 expect(discard).toHaveBeenCalledTimes(1); expect(start).toHaveBeenCalledTimes(2); expect(get).toHaveBeenCalled();
});

test('discarding_a_free_session_asks_for_confirmation',async()=>{
 const done: Draft={...free,exercises:[{...press,sets:[{weight_kg:80,reps:5,completed:true}]}]};
 await logger(done); const discard=vi.spyOn(sessions,'discard').mockResolvedValue();
 fireEvent.click(screen.getByRole('button',{name:'Descartar sesión'}));
 const modal=await screen.findByRole('dialog',{name:'¿Descartar esta sesión?'});
 expect(modal.textContent).toContain('Se perderá el borrador: 1 serie completada.');
 expect(discard).not.toHaveBeenCalled(); expect(push).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Seguir registrando'}));
 expect(screen.queryByRole('dialog')).toBeNull(); expect(discard).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Descartar sesión'}));
 fireEvent.click(await screen.findByRole('button',{name:'Confirmar descarte'}));
 await waitFor(()=>expect(push).toHaveBeenCalledWith('/app/entreno')); expect(discard).toHaveBeenCalledTimes(1);
});

test('the_free_session_screens_follow_the_shell_patterns',async()=>{
 const focus=vi.fn(); vi.spyOn(sessions,'draft').mockResolvedValue(free);
 render(<FocusedFlowContext.Provider value={focus}><NewSession/></FocusedFlowContext.Provider>);
 await screen.findByRole('heading',{name:'Registrar sesión'});
 expect(focus).toHaveBeenCalledWith(true);
 const css=readCss('app/sessions/sessions.css');
 expect(css.colors('hex')).toEqual([]); expect(css.colors('rgb')).toEqual([]);
  const rules=css.list.filter(rule=>['session-hero','session-save-routine','session-free','session-repeated','session-header-name'].some(name=>rule.selectors.some(selector=>selector.includes(name))));
  expect(css.lengths(['width'],{rules}).filter(length=>length.unit==='px')).toEqual([]);
});

test('the_free_session_layout_keeps_controls_clear_at_small_widths',async()=>{
 const save=vi.spyOn(sessions,'save').mockRejectedValueOnce(new Error('offline')).mockRejectedValueOnce(new SessionConflictError('version_conflict',{...free,version:2}));
 await logger({...free,exercises:[press]});
 const group=screen.getByRole('group',{name:/^Serie 1 de Press banca/});
 const labels=within(group).getAllByText(/^(Peso, kg|Repeticiones|Completada)$/);
 expect(labels.map(l=>l.textContent)).toEqual(['Peso, kg','Repeticiones','Completada']);
 expect(labels.every(l=>l.closest('.ui-field, .ui-checkbox')!.parentElement===group)).toBe(true);
 const done=within(group).getByRole('checkbox');
 expect(done.closest('label')!.firstChild!.textContent).toBe('Completada');
 const weight=within(group).getByLabelText('Peso, kg');
 fireEvent.change(weight,{target:{value:'5,2,1'}});
 expect(within(weight.closest('.ui-field')!).getByRole('alert')).toBeTruthy();
 expect(group.querySelectorAll(':scope > .ui-field, :scope > .ui-checkbox')).toHaveLength(3); expect(group.querySelectorAll(':scope > .ui-field')).toHaveLength(2); expect(group.querySelectorAll(':scope > .ui-checkbox')).toHaveLength(1);
 fireEvent.change(weight,{target:{value:'50'}});
 const hint=await screen.findByText('Vuelve a guardar para poder terminar.');
 const finish=screen.getByRole('button',{name:'Terminar sesión'}),footer=finish.closest('footer')!;
 expect(finish.className).toContain('ui-button--primary'); expect(footer.className).toBe('ui-action-bar');
 const discard=screen.getByRole('button',{name:'Descartar sesión'});
 expect(footer.contains(discard)).toBe(true); expect(discard.className).not.toMatch(/primary/);
 fireEvent.click(discard);
 for(const name of ['Confirmar descarte','Seguir registrando']) expect(screen.getByRole('button',{name}).className).not.toMatch(/primary/);
 fireEvent.click(screen.getByRole('button',{name:'Seguir registrando'}));
 expect(footer.contains(hint)).toBe(false); expect(hint.compareDocumentPosition(footer)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 expect(screen.getByRole('button',{name:'Volver a guardar'})).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'Volver a guardar'}));
 const conflict=await screen.findByText('Carga la última versión para poder terminar.');
 expect(footer.contains(conflict)).toBe(false); expect(save).toHaveBeenCalledTimes(2);
 const css=readCss('app/sessions/sessions.css');
 expect(css.uses('.session-finish button')).toBe(false);
 const shared=readCss('app/ui/ui.css');
 expect(shared.rules('.ui-checkbox',{media:null,match:'exact'})).toContainEqual(expect.objectContaining({'justify-items':'center','align-items':'center'}));
 expect(shared.find('.ui-button--primary',{media:null,match:'exact'}).flatMap(rule=>rule.declarations.filter(d=>d.value.includes('var(--action-primary)')))).not.toEqual([]);
 expect(shared.rules('.ui-action-bar',{media:null,match:'exact'})).toContainEqual(expect.objectContaining({position:'sticky',bottom:'calc(var(--space-sm) + env(safe-area-inset-bottom))','z-index':'var(--z-sticky)'}));
 expect(css.rules('.session-set')).toContainEqual(expect.objectContaining({'grid-template-columns':'auto minmax(0, 1fr) minmax(0, 1fr) auto'}));
 expect(shared.rules('.ui-control',{media:null,match:'exact'})).toContainEqual(expect.objectContaining({width:'100%'}));
 expect(css.rules('.session-set',{match:'exact'})).not.toContainEqual({'grid-template-columns':'1fr 1fr'});
 expect(css.rules('.session-set',{media:'(max-width: 600px)',match:'exact'})).toContainEqual({gap:'8px'});expect(css.rules('.session-set label',{media:'(max-width: 600px)'})).toContainEqual(expect.objectContaining({'font-size':'0.75rem'}));
 expect(shared.rules('.ui-action-bar',{media:null,match:'exact'})).toContainEqual(expect.objectContaining({'grid-auto-flow':'column','grid-auto-columns':'minmax(0, 1fr)'})); expect(shared.find('.ui-action-bar',{match:'mentions'}).filter(rule=>rule.media.length)).toEqual([]);
});
