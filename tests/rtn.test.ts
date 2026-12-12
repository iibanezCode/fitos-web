vi.mock('next/navigation',()=>({useRouter:()=>({push:vi.fn()})}));
import React from 'react';
import {afterEach,expect,test,vi} from 'vitest';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {routines} from '../app/routines/api';
import {RoutineEditor} from '../app/routines/RoutineEditor';
import {RoutineDetail} from '../app/routines/RoutineDetail';
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
test('a_member_creates_a_routine',async()=>{
 const input={name:'Mi rutina',exercises:[{exercise_id:'a',target_sets:3,target_reps:8},{exercise_id:'b',target_sets:2,target_reps:12}]};
 document.cookie='fitos_csrf=csrf';
 for(const wrapped of [true,false]){const result={id:'r',...input};const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify(wrapped?{routine:result}:result),{status:201}));vi.stubGlobal('fetch',fetcher);expect(await routines.create(input)).toEqual(result);expect(fetcher).toHaveBeenCalledWith('/api/routines',expect.objectContaining({method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':'csrf'},body:JSON.stringify(input)}));}
 document.cookie='fitos_csrf=; Max-Age=0';
});
test('the_editor_saves_the_exercises_in_order',async()=>{
 vi.spyOn(routines,'exercises').mockResolvedValue([{id:'a',slug:'a',name:'Press banca'},{id:'b',slug:'b',name:'Sentadilla'},{id:'c',slug:'c',name:'Remo'}]);
 const create=vi.spyOn(routines,'create').mockImplementation(async data=>({id:'r',...data}));render(React.createElement(RoutineEditor));
 fireEvent.change(screen.getByLabelText('Nombre de la rutina'),{target:{value:'Fuerza'}});
 for(const name of ['Press banca','Sentadilla','Remo']){fireEvent.click(screen.getByRole('button',{name:'Añadir ejercicio'}));fireEvent.click(await screen.findByRole('button',{name}));}
 fireEvent.click(screen.getByRole('button',{name:'Subir ejercicio Remo'}));fireEvent.click(screen.getByRole('button',{name:'Quitar ejercicio Sentadilla'}));fireEvent.click(screen.getByRole('button',{name:'Continuar a objetivos'}));
 fireEvent.change(screen.getByLabelText('Series de Remo'),{target:{value:'4'}});fireEvent.change(screen.getByLabelText('Repeticiones de Press banca'),{target:{value:'8'}});fireEvent.change(screen.getByLabelText('Notas de Remo'),{target:{value:'Controlado'}});
 fireEvent.click(screen.getByRole('button',{name:'Continuar a revisar'}));fireEvent.click(screen.getByRole('button',{name:'Guardar rutina'}));
 await waitFor(()=>expect(create).toHaveBeenCalledWith({name:'Fuerza',notes:'',exercises:[{exercise_id:'a',target_sets:3,target_reps:8,notes:''},{exercise_id:'c',target_sets:4,target_reps:10,notes:'Controlado'}]}));expect(await screen.findByText('Rutina guardada · 2 ejercicios')).toBeTruthy();
});
test('the_detail_offers_editar_empezar_and_the_lifecycle_actions',async()=>{
 vi.spyOn(routines,'get').mockResolvedValue({id:'r',name:'Fuerza',exercises:[{exercise_id:'a',name:'Press banca',target_sets:3,target_reps:8}]});render(React.createElement(RoutineDetail,{id:'r'}));const edit=await screen.findByRole('button',{name:'Editar'});expect(edit.closest('[role="group"]')).toBe(screen.getByRole('button',{name:'Empezar rutina Fuerza'}).closest('[role="group"]'));expect(screen.getByRole('button',{name:'Empezar rutina Fuerza'})).toBeTruthy();for(const name of ['Duplicar','Archivar','Eliminar'])expect(screen.getByRole('button',{name})).toBeTruthy();
});
