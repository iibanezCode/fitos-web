import React from 'react';
import {afterEach, expect, test, vi} from 'vitest';
import {act, cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {sessions, SessionConflictError, SessionError} from '../app/sessions/api';
import {SessionLogger} from '../app/sessions/SessionLogger';
import type {Draft} from '../app/sessions/types';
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
test('loading empty error retry and failed autosave retain input with unload guard',async()=>{
 const get=vi.spyOn(sessions,'draft').mockResolvedValue(null); render(<SessionLogger/>); expect(screen.getByRole('status').textContent).toContain('Recuperando'); await screen.findByText('No tienes una sesión en curso'); cleanup();
 get.mockRejectedValueOnce(new Error()).mockResolvedValueOnce(draft); render(<SessionLogger/>); fireEvent.click(await screen.findByText('Volver a cargar')); await screen.findByLabelText('Peso, kg');
 const save=vi.spyOn(sessions,'save').mockRejectedValueOnce(new Error()).mockImplementation(async(v,exercises)=>({...draft,version:v+1,exercises}));
 const clean=new Event('beforeunload',{cancelable:true}); window.dispatchEvent(clean); expect(clean.defaultPrevented).toBe(false); edit(); await screen.findByText('No se ha guardado todavía'); expect((screen.getByLabelText('Peso, kg') as HTMLInputElement).value).toBe('50');
 const dirty=new Event('beforeunload',{cancelable:true}); window.dispatchEvent(dirty); expect(dirty.defaultPrevented).toBe(true); fireEvent.click(screen.getByText('Volver a guardar')); await screen.findByText('Guardado'); expect(save.mock.calls.map(c=>c[0])).toEqual([2,2]);
 const saved=new Event('beforeunload',{cancelable:true}); window.dispatchEvent(saved); expect(saved.defaultPrevented).toBe(false);
});

import NewSession from '../app/app/entreno/sesiones/nueva/page';
import {Shell} from '../app/shell/Shell';
vi.mock('next/navigation',()=>({usePathname:()=>'/app/entreno/sesiones/nueva',useRouter:()=>({push:vi.fn()}),useSearchParams:()=>new URLSearchParams()}));
test('the_real_logger_route_hides_bottom_navigation_inside_the_shell',async()=>{
 vi.spyOn(sessions,'draft').mockResolvedValue(draft); render(<Shell><NewSession/></Shell>); await screen.findByLabelText('Peso, kg'); expect(screen.queryByRole('navigation',{name:'Navegación inferior'})).toBeNull();
});
