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

test('a_refused_save_stops_autosave_and_loading_the_latest_clears_the_gate',async()=>{
 const finish=vi.spyOn(sessions,'finish').mockResolvedValue({session:{},summary:{duration_s:1,sets:1,volume_kg:600}}); const save=await conflict();
 expect((screen.getByLabelText('Peso, kg') as HTMLInputElement).value).toBe('50'); expect(screen.getByRole('button',{name:'Terminar sesión'}).hasAttribute('disabled')).toBe(true); fireEvent.click(screen.getByText('Terminar sesión')); expect(finish).not.toHaveBeenCalled(); expect(screen.getByRole('group',{name:'Serie 1 de Press'}).closest('fieldset')?.disabled).toBe(true);
 vi.mocked(sessions.draft).mockResolvedValue(latest); fireEvent.click(screen.getByText('Cargar la última versión')); await waitFor(()=>expect((screen.getByLabelText('Peso, kg') as HTMLInputElement).value).toBe('60')); expect(save).toHaveBeenCalledTimes(1);
 const list=screen.getByRole('region',{name:'Tus cambios sin guardar'}); expect(list.textContent).toContain('50 kg × 8'); expect(list.querySelector('input')).toBeNull();
 expect(screen.getByRole('button',{name:'Terminar sesión'}).hasAttribute('disabled')).toBe(false); fireEvent.click(screen.getByText('Descartar lista')); expect(screen.queryByRole('region')).toBeNull(); fireEvent.click(screen.getByText('Terminar sesión')); await screen.findByText('Sesión guardada'); expect(finish).toHaveBeenCalledWith(3);
});
test('conflict without a draft can retry latest or recognize a removed draft',async()=>{
 vi.spyOn(sessions,'save').mockRejectedValue(new SessionConflictError('version_conflict',null)); await logger(); edit(); await screen.findByRole('alert'); vi.mocked(sessions.draft).mockRejectedValueOnce(new Error()).mockResolvedValueOnce(null);
 fireEvent.click(screen.getByText('Cargar la última versión')); await screen.findByText('No se ha podido completar la solicitud. Inténtalo de nuevo.'); expect(screen.getByText('Terminar sesión').hasAttribute('disabled')).toBe(true); fireEvent.click(screen.getByText('Cargar la última versión')); await screen.findByText('Esta sesión ya no está en curso'); expect(screen.getByRole('region',{name:'Tus cambios sin guardar'})).toBeTruthy();
});
test('finish waits for queued and failed saves and uses the drained version',async()=>{
 let accept!: (d:Draft)=>void; const save=vi.spyOn(sessions,'save').mockImplementationOnce(()=>new Promise(r=>{accept=r;})).mockRejectedValueOnce(new Error()).mockImplementation(async(v,exercises)=>({...draft,version:v+1,exercises}));
 const finish=vi.spyOn(sessions,'finish').mockRejectedValueOnce(new SessionError('invalid_set',422)).mockRejectedValueOnce(new SessionConflictError('version_conflict',latest)); await logger(); edit(); await waitFor(()=>expect(save).toHaveBeenCalledTimes(1)); edit('55'); expect(screen.getByText('Terminar sesión').hasAttribute('disabled')).toBe(true);
 await act(async()=>accept({...draft,version:3,exercises:[{...draft.exercises[0],sets:[{weight_kg:50,reps:8,completed:false}]}]})); await screen.findByText('No se ha guardado todavía'); expect(screen.getByText('Terminar sesión').hasAttribute('disabled')).toBe(true);
 fireEvent.click(screen.getByText('Volver a guardar')); await screen.findByText('Guardado'); fireEvent.click(screen.getByText('Terminar sesión')); await screen.findByText('Revisa las series completadas'); expect(finish).toHaveBeenCalledWith(4); fireEvent.click(screen.getByText('Terminar sesión')); await screen.findByText('Esta sesión cambió en otro dispositivo');
});
test('finish_validation_details_keep_the_draft_editable',async()=>{
 vi.spyOn(sessions,'lastTime').mockResolvedValue(null);
 vi.spyOn(sessions,'finish').mockRejectedValueOnce(new SessionError('no_completed_set',422)).mockRejectedValueOnce(new SessionError('invalid_set',422,{exercise_index:0,set_index:0,reason:'reps'}));
 await logger(); fireEvent.click(screen.getByRole('button',{name:'Terminar sesión'})); await screen.findByText('Completa al menos una serie antes de terminar.');
 fireEvent.click(screen.getByRole('button',{name:'Terminar sesión'})); await screen.findByText('Revisa repeticiones en Press, serie 1.'); expect(screen.getByLabelText('Peso, kg').closest('fieldset')?.disabled).toBe(false);
});
