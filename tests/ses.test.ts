import React from 'react';
import {afterEach, expect, test, vi} from 'vitest';
import {act, cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {sessions, SessionConflictError, SessionError} from '../app/sessions/api';
import {SessionLogger} from '../app/sessions/SessionLogger';
import type {Draft} from '../app/sessions/types';
import {routines} from '../app/routines/api';
const draft: Draft={version:2,started_at:'2026-12-01T10:00:00Z',routine_name:'Fuerza',exercises:[{exercise_id:'a',name:'Press',notes:'Controlado',sets:[{weight_kg:40,reps:8,completed:false}]}]};
const latest: Draft={...draft,version:3,exercises:[{...draft.exercises[0],sets:[{weight_kg:60,reps:10,completed:true}]}]};
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
async function logger() {vi.spyOn(sessions,'draft').mockResolvedValue(draft); render(React.createElement(SessionLogger)); await screen.findByLabelText('Peso, kg');}
function edit(value='50') {fireEvent.change(screen.getByLabelText('Peso, kg'),{target:{value}});}
async function conflict() {const save=vi.spyOn(sessions,'save').mockRejectedValue(new SessionConflictError('version_conflict',latest)); await logger(); edit(); await screen.findByText('Esta sesión cambió en otro dispositivo'); return save;}

import {StartRoutine} from '../app/sessions/StartRoutine';
const {push}=vi.hoisted(()=>({push:vi.fn()}));
vi.mock('next/navigation',()=>({useRouter:()=>({push})}));
test('starting_a_routine_creates_the_draft',async()=>{
 document.cookie='fitos_csrf=csrf';
 const pending={...draft,exercises:[{...draft.exercises[0],sets:[{weight_kg:null,reps:8,completed:false},{weight_kg:null,reps:8,completed:false}]}]};
 for(const body of [{draft:pending},pending]) {const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify(body),{status:201})); vi.stubGlobal('fetch',fetcher); expect(await sessions.start('r')).toEqual(pending); expect(fetcher).toHaveBeenCalledWith('/api/sessions/draft',expect.objectContaining({method:'POST',body:JSON.stringify({routine_id:'r'}),headers:{'Content-Type':'application/json','X-CSRF-Token':'csrf'}}));}
 document.cookie='fitos_csrf=; Max-Age=0';
});
test('a_stale_save_keeps_the_saved_version',async()=>{
 const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify({error:{code:'version_conflict'},draft:latest}),{status:409})); vi.stubGlobal('fetch',fetcher); const error=await sessions.save(2,draft.exercises,draft.started_at).catch(e=>e); expect(error).toBeInstanceOf(SessionConflictError); expect(error.draft.version).toBe(3); expect(fetcher).toHaveBeenCalledTimes(1); expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({base_version:2,started_at:draft.started_at,exercises:[{exercise_id:'a',notes:'Controlado',sets:draft.exercises[0].sets}]});
});
test('the_member_chooses_what_to_do_with_the_draft',async()=>{
 vi.spyOn(sessions,'draft').mockResolvedValue(draft); const post=vi.spyOn(sessions,'start').mockResolvedValue(draft), discard=vi.spyOn(sessions,'discard').mockResolvedValue();
 const open=async()=>{fireEvent.click(screen.getByRole('button',{name:'Empezar rutina Fuerza'})); await screen.findByRole('dialog');};
 render(React.createElement(StartRoutine,{id:'r',name:'Fuerza'})); await open(); expect(screen.getByText('Fuerza')).toBeTruthy(); fireEvent.click(screen.getByText('Cancelar')); expect(post).not.toHaveBeenCalled(); expect(discard).not.toHaveBeenCalled();
 await open(); fireEvent.click(screen.getByText('Continuar')); expect(push).toHaveBeenCalledWith('/app/entreno/sesiones/nueva'); expect(post).not.toHaveBeenCalled(); fireEvent.click(screen.getByText('Descartar y empezar')); expect(discard).not.toHaveBeenCalled(); fireEvent.click(screen.getByText('Confirmar descarte y empezar')); await waitFor(()=>expect(post).toHaveBeenCalled()); expect(discard.mock.invocationCallOrder[0]).toBeLessThan(post.mock.invocationCallOrder[0]);
});
test('a_draft_saved_on_one_device_resumes_on_another',async()=>{
 vi.spyOn(sessions,'draft').mockResolvedValue(latest); const save=vi.spyOn(sessions,'save').mockImplementation(async(v,exercises)=>({...latest,version:v+1,exercises})); render(React.createElement(SessionLogger)); await screen.findByLabelText('Peso, kg'); expect((screen.getByLabelText('Peso, kg') as HTMLInputElement).value).toBe('60'); expect((screen.getByRole('checkbox') as HTMLInputElement).checked).toBe(true); edit('65'); await waitFor(()=>expect(save).toHaveBeenCalledWith(3,expect.any(Array),latest.started_at));
});
test('the_web_keeps_the_input_and_offers_the_latest',async()=>{
 const save=await conflict(); expect((screen.getByLabelText('Peso, kg') as HTMLInputElement).value).toBe('50'); expect(screen.getByText('Cargar la última versión')).toBeTruthy(); await act(async()=>{}); expect(save).toHaveBeenCalledTimes(1);
});
test('terminar_waits_for_the_latest_version',async()=>{
 const finish=vi.spyOn(sessions,'finish'); await conflict(); const button=screen.getByRole('button',{name:'Terminar sesión'}); expect(button.hasAttribute('disabled')).toBe(true); fireEvent.click(button); expect(finish).not.toHaveBeenCalled(); vi.mocked(sessions.draft).mockResolvedValue(latest); fireEvent.click(screen.getByText('Cargar la última versión')); await waitFor(()=>expect(button.hasAttribute('disabled')).toBe(false)); expect((screen.getByLabelText('Peso, kg') as HTMLInputElement).value).toBe('60'); expect(screen.getByRole('region',{name:'Tus cambios sin guardar'}).textContent).toContain('50 kg × 8');
});
test('add_set_copies_the_previous_set',async()=>{
 vi.spyOn(sessions,'lastTime').mockResolvedValue(null);
 vi.spyOn(sessions,'save').mockImplementation(async(v,exercises)=>({...draft,version:v+1,exercises}));
 await logger(); fireEvent.click(screen.getByRole('button',{name:'Añadir serie'}));
 const groups=screen.getAllByRole('group',{name:/Serie \d de Press/}); expect(groups).toHaveLength(2);
 const second=groups[1]; const inputs=second.querySelectorAll('input');
 expect((inputs[0] as HTMLInputElement).value).toBe('40'); expect((inputs[0] as HTMLInputElement).inputMode).toBe('decimal'); expect((inputs[1] as HTMLInputElement).value).toBe('8'); expect((inputs[1] as HTMLInputElement).inputMode).toBe('numeric'); expect((inputs[2] as HTMLInputElement).checked).toBe(false);
 expect(inputs[0].getAttribute('type')).toBe('text'); expect(inputs[1].getAttribute('type')).toBe('text'); expect(inputs[1].getAttribute('pattern')).toBe('[0-9]*');
 fireEvent.change(inputs[0],{target:{value:'52,5'}}); expect((inputs[0] as HTMLInputElement).value).toBe('52,5');
 fireEvent.change(inputs[0],{target:{value:'5,2,1'}}); expect(screen.getAllByRole('alert').some(a=>a.textContent==='Escribe un número, por ejemplo 52,5')).toBe(true); expect(screen.getByRole('button',{name:'Terminar sesión'}).hasAttribute('disabled')).toBe(true);
 fireEvent.change(inputs[0],{target:{value:'52,5'}});
 fireEvent.change(inputs[0],{target:{value:'0'}}); fireEvent.click(screen.getByRole('button',{name:'Añadir serie'}));
 const third=screen.getByRole('group',{name:'Serie 3 de Press'}); expect((third.querySelector('input') as HTMLInputElement).value).toBe('0');
});
test('exercises_change_during_the_session',async()=>{
 const two:Draft={...draft,exercises:[...draft.exercises,{exercise_id:'b',name:'Remo',sets:[{weight_kg:0,reps:5,completed:false}]}]};
 vi.spyOn(sessions,'draft').mockResolvedValue(two); vi.spyOn(sessions,'lastTime').mockResolvedValue(null);
 const catalog=vi.spyOn(routines,'exercises').mockResolvedValue([{id:'c',slug:'sentadilla',name:'Sentadilla'}]);
 const save=vi.spyOn(sessions,'save').mockImplementation(async(v,exercises)=>({...two,version:v+1,exercises}));
 render(React.createElement(SessionLogger)); await screen.findByText('Remo');
 fireEvent.click(screen.getByRole('button',{name:'Subir ejercicio Remo'}));
 await waitFor(()=>expect(save.mock.lastCall?.[1].map(e=>e.exercise_id)).toEqual(['b','a']));
 fireEvent.click(screen.getByRole('button',{name:'Quitar ejercicio Press'}));
 await waitFor(()=>expect(save.mock.lastCall?.[1].map(e=>e.exercise_id)).toEqual(['b']));
 fireEvent.click(screen.getByRole('button',{name:'Añadir ejercicio'})); await screen.findByRole('dialog'); await screen.findByRole('button',{name:'Sentadilla'});
 fireEvent.click(screen.getByRole('button',{name:'Sentadilla'}));
 await waitFor(()=>expect(save.mock.lastCall?.[1].map(e=>e.exercise_id)).toEqual(['b','c']));
 expect(save.mock.lastCall?.[1][1].sets[0].weight_kg).toBeNull(); expect(catalog).toHaveBeenCalled();
});
test('finishing_returns_the_summary',async()=>{
 vi.spyOn(sessions,'lastTime').mockResolvedValue(null);
 const finish=vi.spyOn(sessions,'finish').mockResolvedValue({session:{id:'s'},summary:{duration_s:125,sets:3,volume_kg:1200.5,new_records:[]}});
 await logger(); fireEvent.click(screen.getByRole('button',{name:'Terminar sesión'}));
 await screen.findByText('Sesión guardada'); expect(screen.getByLabelText('Resumen de la sesión').textContent).toContain('2 min 5 s'); expect(screen.getByLabelText('Resumen de la sesión').textContent).toContain('3'); expect(screen.getByLabelText('Resumen de la sesión').textContent).toContain('1200,5 kg'); expect(screen.queryByRole('button',{name:'Terminar sesión'})).toBeNull(); expect(finish).toHaveBeenCalledWith(2);
});
test('structural_edits_queue_behind_an_in_flight_save',async()=>{
 const two:Draft={...draft,exercises:[...draft.exercises,{exercise_id:'b',name:'Remo',sets:[{weight_kg:0,reps:5,completed:false}]}]};
 vi.spyOn(sessions,'draft').mockResolvedValue(two); vi.spyOn(sessions,'lastTime').mockResolvedValue(null);
 vi.spyOn(routines,'exercises').mockResolvedValue([{id:'c',slug:'sentadilla',name:'Sentadilla'}]);
 let acknowledge!: (value:Draft)=>void;
 const save=vi.spyOn(sessions,'save').mockImplementationOnce(()=>new Promise(r=>{acknowledge=r;})).mockImplementation(async(v,exercises)=>({...two,version:v+1,exercises}));
 render(React.createElement(SessionLogger)); await screen.findByText('Remo');
 fireEvent.click(screen.getByRole('button',{name:'Subir ejercicio Remo'})); await waitFor(()=>expect(save).toHaveBeenCalledTimes(1));
 fireEvent.click(screen.getByRole('button',{name:'Quitar ejercicio Press'})); fireEvent.click(screen.getByRole('button',{name:'Añadir ejercicio'}));
 fireEvent.click(await screen.findByRole('button',{name:'Sentadilla'})); expect(save).toHaveBeenCalledTimes(1);
 await act(async()=>acknowledge({...two,version:3,exercises:[two.exercises[1],two.exercises[0]]}));
 await waitFor(()=>expect(save).toHaveBeenCalledTimes(2)); expect(save.mock.calls[1][0]).toBe(3); expect(save.mock.calls[1][1].map(e=>e.exercise_id)).toEqual(['b','c']); expect(save.mock.calls[1][2]).toBe(two.started_at);
});

test('an_invalid_weight_keeps_the_last_valid_value_and_blocks_terminar',async()=>{
 const two:Draft={...draft,exercises:[...draft.exercises,{exercise_id:'b',name:'Remo',sets:[{weight_kg:30,reps:5,completed:false}]}]};
 vi.spyOn(sessions,'draft').mockResolvedValue(two); vi.spyOn(sessions,'lastTime').mockResolvedValue(null);
 const save=vi.spyOn(sessions,'save').mockImplementation(async(v,exercises)=>({...two,version:v+1,exercises}));
 render(React.createElement(SessionLogger)); await screen.findByText('Remo');
 const terminar=()=>screen.getByRole('button',{name:'Terminar sesión'}) as HTMLButtonElement;
 const weight=screen.getAllByLabelText('Peso, kg')[0];
 fireEvent.change(weight,{target:{value:'52,5'}}); await waitFor(()=>expect(save.mock.lastCall?.[1][0].sets[0].weight_kg).toBe(52.5));
 fireEvent.change(weight,{target:{value:'5,2,1'}}); expect(screen.getAllByRole('alert').some(a=>a.textContent==='Escribe un número, por ejemplo 52,5')).toBe(true);
 await act(async()=>{await new Promise(r=>setTimeout(r,50));}); expect(terminar().disabled).toBe(true);
 expect(save.mock.calls.every(call=>call[1][0].sets[0].weight_kg===52.5)).toBe(true);
 fireEvent.click(screen.getAllByRole('button',{name:'Añadir serie'})[0]);
 expect((screen.getAllByRole('group',{name:/Serie 2 de Press/})[0].querySelector('input') as HTMLInputElement).value).toBe('52,5');
 fireEvent.click(screen.getByRole('button',{name:'Bajar ejercicio Press'}));
 expect(terminar().disabled).toBe(true);
 fireEvent.click(screen.getByRole('button',{name:'Quitar ejercicio Press'}));
 await waitFor(()=>expect(terminar().disabled).toBe(false));
});
