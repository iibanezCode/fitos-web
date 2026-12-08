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

test('the_logger_resumes_the_saved_draft_and_autosaves_in_order',async()=>{
 let accept!: (d: Draft)=>void;
 const save=vi.spyOn(sessions,'save').mockImplementationOnce(()=>new Promise(r=>{accept=r;})).mockImplementation(async(v,exercises)=>({...draft,version:v+1,exercises}));
 await logger(); edit('50'); await waitFor(()=>expect(save).toHaveBeenCalledTimes(1)); const unloading=new Event('beforeunload',{cancelable:true}); window.dispatchEvent(unloading); expect(unloading.defaultPrevented).toBe(true); edit('55'); fireEvent.change(screen.getByLabelText('Repeticiones'),{target:{value:'12'}}); expect(save).toHaveBeenCalledTimes(1);
 await act(async()=>accept({...draft,version:3,exercises:[{...draft.exercises[0],sets:[{weight_kg:50,reps:8,completed:false}]}]}));
 await waitFor(()=>expect(save).toHaveBeenCalledTimes(2)); expect(save.mock.calls[0][0]).toBe(2); expect(save.mock.calls[1][0]).toBe(3); expect(save.mock.calls[1][1][0].sets[0]).toEqual({weight_kg:55,reps:12,completed:false}); expect(save.mock.calls[1][2]).toBe(draft.started_at);
 await screen.findByText('Guardado'); expect((screen.getByLabelText('Peso, kg') as HTMLInputElement).value).toBe('55');
});
test('loading_empty_error_retry_and_failed_autosave_retain_input_with_unload_guard',async()=>{
 vi.spyOn(sessions,'lastTime').mockResolvedValue(null);
 const get=vi.spyOn(sessions,'draft').mockResolvedValue(null); render(<SessionLogger/>); expect(screen.getByRole('status').textContent).toContain('Recuperando'); await screen.findByText('No tienes una sesión en curso'); cleanup();
 get.mockRejectedValueOnce(new Error()).mockResolvedValueOnce(draft); render(<SessionLogger/>); fireEvent.click(await screen.findByText('Volver a cargar')); await screen.findByLabelText('Peso, kg');
 const save=vi.spyOn(sessions,'save').mockRejectedValueOnce(new Error()).mockImplementation(async(v,exercises)=>({...draft,version:v+1,exercises}));
 const clean=new Event('beforeunload',{cancelable:true}); window.dispatchEvent(clean); expect(clean.defaultPrevented).toBe(false); edit(); await screen.findByText('No se ha guardado todavía'); expect((screen.getByLabelText('Peso, kg') as HTMLInputElement).value).toBe('50');
 await waitFor(()=>{const dirty=new Event('beforeunload',{cancelable:true}); window.dispatchEvent(dirty); expect(dirty.defaultPrevented).toBe(true);}); fireEvent.click(screen.getByText('Volver a guardar')); await screen.findByText('Guardado'); expect(save.mock.calls.map(c=>c[0])).toEqual([2,2]);
 await waitFor(()=>{const saved=new Event('beforeunload',{cancelable:true}); window.dispatchEvent(saved); expect(saved.defaultPrevented).toBe(false);});
});

import NewSession from '../app/app/entreno/sesiones/nueva/page';
import {Shell} from '../app/shell/Shell';
vi.mock('next/navigation',()=>({usePathname:()=>'/app/entreno/sesiones/nueva',useRouter:()=>({push:vi.fn()}),useSearchParams:()=>new URLSearchParams()}));
test('the_real_logger_route_hides_bottom_navigation_inside_the_shell',async()=>{
 vi.spyOn(sessions,'draft').mockResolvedValue(draft); render(<Shell><NewSession/></Shell>); await screen.findByLabelText('Peso, kg'); expect(screen.queryByRole('navigation',{name:'Navegación inferior'})).toBeNull();
});
test('last_time_shows_latest_finished_sets_or_an_empty_state',async()=>{
 const last=vi.spyOn(sessions,'lastTime').mockResolvedValueOnce({performed_at:'2026-12-01T10:00:00Z',sets:[{weight_kg:0,reps:8}]}).mockResolvedValueOnce(null);
 await logger(); await screen.findByText(/Última vez:.*0 kg × 8/); expect(last).toHaveBeenCalledTimes(1); cleanup();
 await logger(); await screen.findByText('Aún no hay una sesión anterior.');
});
test('last_time_failure_can_retry_and_stale_removed_results_are_ignored',async()=>{
 let resolve!: (value: {performed_at:string;sets:{weight_kg:number;reps:number}[]})=>void;
 const last=vi.spyOn(sessions,'lastTime').mockRejectedValueOnce(new Error()).mockImplementationOnce(()=>new Promise(r=>{resolve=r;}));
 vi.spyOn(sessions,'save').mockImplementation(async(v,exercises)=>({...draft,version:v+1,exercises}));
 await logger(); fireEvent.click(await screen.findByRole('button',{name:'Reintentar última vez'})); await waitFor(()=>expect(last).toHaveBeenCalledTimes(2)); fireEvent.click(screen.getByRole('button',{name:'Quitar ejercicio Press'}));
 await act(async()=>resolve({performed_at:'2026-12-01T10:00:00Z',sets:[{weight_kg:20,reps:8}]})); expect(screen.queryByText(/20 kg × 8/)).toBeNull();
});
test('exercise_picker_failure_can_retry_without_changing_the_draft',async()=>{
 vi.spyOn(sessions,'lastTime').mockResolvedValue(null); const save=vi.spyOn(sessions,'save').mockImplementation(async(v,exercises)=>({...draft,version:v+1,exercises}));
 const catalog=vi.spyOn(routines,'exercises').mockRejectedValueOnce(new Error()).mockResolvedValueOnce([{id:'b',slug:'remo',name:'Remo'}]);
 await logger(); fireEvent.click(screen.getByRole('button',{name:'Añadir ejercicio'}));
 fireEvent.click(await screen.findByRole('button',{name:'Volver a cargar'})); fireEvent.click(await screen.findByRole('button',{name:'Remo'}));
 await waitFor(()=>expect(screen.getByText('Remo')).toBeTruthy()); expect(catalog).toHaveBeenCalledTimes(2); expect(save).toHaveBeenCalled();
});
