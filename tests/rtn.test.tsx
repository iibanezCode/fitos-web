import React from 'react';
import {afterEach, expect, test, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {sessions} from '../app/sessions/api';
import {routines, RoutineError} from '../app/routines/api';
import {SessionLogger} from '../app/sessions/SessionLogger';
import type {Draft, FinishResult} from '../app/sessions/types';
vi.mock('next/navigation',()=>({useRouter:()=>({push:vi.fn()})}));
const set={weight_kg:80,reps:5,completed:true};
const free: Draft={id:'s1',version:4,started_at:'2026-12-11T10:00:00Z',routine_id:null,routine_name:'Pecho y espalda',free:true,exercises:[{exercise_id:'bp',name:'Press banca',sets:[set,set]}]};
const fromRoutine: Draft={version:4,started_at:'2026-12-11T10:00:00Z',routine_id:'r1',routine_name:'Torso A',exercises:free.exercises};
const result=(id?:string): FinishResult=>({session:id?{id}:{},summary:{duration_s:2892,sets:2,volume_kg:800,new_records:[]}});
const saved={id:'new1',name:'Pecho y espalda',notes:null,archived:false,exercises:[]};
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();cleanup();});
async function finishWith(draft: Draft, finish: FinishResult) {
 vi.spyOn(sessions,'draft').mockResolvedValue(draft); vi.spyOn(sessions,'lastTime').mockResolvedValue(null); vi.spyOn(sessions,'finish').mockResolvedValue(finish);
 render(<SessionLogger/>); await screen.findByRole('heading',{name:'Registrar sesión'});
 await waitFor(()=>expect((screen.getByRole('button',{name:'Terminar sesión'}) as HTMLButtonElement).disabled).toBe(false));
 fireEvent.click(screen.getByRole('button',{name:'Terminar sesión'})); await screen.findByRole('heading',{name:'Sesión guardada'});
}

test('a_free_session_is_saved_as_a_routine',async()=>{
 document.cookie='fitos_csrf=csrf';
 const fetchMock=vi.fn().mockResolvedValue(new Response(JSON.stringify({routine:{...saved,exercises:[{exercise_id:'bp',slug:'bench',name:'Press banca',custom:false,archived:false,target_sets:2,target_reps:5,notes:''}]}}),{status:201}));
 vi.stubGlobal('fetch',fetchMock);
 const routine=await routines.fromSession('s1');
 expect(fetchMock.mock.calls[0][0]).toBe('/api/sessions/s1/routine'); expect(fetchMock.mock.calls[0][1].method).toBe('POST'); expect(fetchMock.mock.calls[0][1].body).toBeUndefined();
 expect(routine).toMatchObject({id:'new1',name:'Pecho y espalda',archived:false}); expect(routine.exercises[0]).toMatchObject({target_sets:2,target_reps:5});
 fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(saved),{status:201}));
 await routines.fromSession('s1','Torso libre'); expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({name:'Torso libre'});
});

test('the_finish_summary_offers_guardar_como_rutina',async()=>{
 const create=vi.spyOn(routines,'fromSession').mockRejectedValueOnce(new RoutineError('network_error')).mockResolvedValue(saved as never);
 await finishWith(free,result('s1'));
 expect((screen.getByLabelText('Nombre de la rutina') as HTMLInputElement).value).toBe('Pecho y espalda');
 fireEvent.click(screen.getByRole('button',{name:'Guardar como rutina'}));
 await screen.findByText('Comprueba tu conexión e inténtalo de nuevo.');
 expect(screen.getByLabelText('Resumen de la sesión')).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'Reintentar'}));
 await screen.findByText('Rutina guardada');
 expect(create).toHaveBeenCalledTimes(2); expect(create).toHaveBeenLastCalledWith('s1',undefined);
 expect(screen.getByRole('link',{name:'Ver rutina «Pecho y espalda»'}).getAttribute('href')).toBe('/app/entreno/rutinas/new1');
 expect(screen.queryByRole('button',{name:'Guardar como rutina'})).toBeNull();
 cleanup(); vi.restoreAllMocks();
 await finishWith(fromRoutine,result('s2'));
 expect(screen.queryByText('Guardar como rutina')).toBeNull(); expect(screen.queryByLabelText('Nombre de la rutina')).toBeNull();
 cleanup(); vi.restoreAllMocks();
 const again=vi.spyOn(routines,'fromSession').mockResolvedValue(saved as never);
 await finishWith(free,result());
 fireEvent.change(screen.getByLabelText('Nombre de la rutina'),{target:{value:'Torso libre'}}); fireEvent.click(screen.getByRole('button',{name:'Guardar como rutina'}));
 await screen.findByText('Rutina guardada'); expect(again).toHaveBeenCalledWith('s1','Torso libre');
});
