import {afterEach,expect,test,vi} from 'vitest';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {routines} from '../app/routines/api';
import {RoutineEditor} from '../app/routines/RoutineEditor';
afterEach(()=>vi.restoreAllMocks());
test('routine_controls_have_names_and_focus_returns_after_the_picker',async()=>{
 vi.spyOn(routines,'get').mockResolvedValue({id:'r',name:'Fuerza',exercises:[{exercise_id:'a',name:'Press banca',target_sets:3,target_reps:10}]});vi.spyOn(routines,'exercises').mockResolvedValue([{id:'b',slug:'b',name:'Remo'}]);render(<RoutineEditor id="r"/>);await screen.findByLabelText('Nombre de la rutina');expect(screen.getByLabelText('Notas de la rutina')).toBeTruthy();
 for(const name of ['Subir ejercicio Press banca','Bajar ejercicio Press banca','Quitar ejercicio Press banca'])expect(screen.getByRole('button',{name})).toBeTruthy();
 const add=screen.getByRole('button',{name:'Añadir ejercicio'});add.focus();fireEvent.click(add);expect(document.activeElement).toBe(screen.getByLabelText('Buscar ejercicio'));const remo=await screen.findByRole('button',{name:'Remo'});remo.focus();fireEvent.keyDown(remo,{key:'Tab'});expect(document.activeElement).toBe(screen.getByRole('button',{name:'Cerrar'}));fireEvent.keyDown(document.activeElement!,{key:'Tab',shiftKey:true});expect(document.activeElement).toBe(remo);
 fireEvent.keyDown(remo,{key:'Escape'});await waitFor(()=>expect(document.activeElement).toBe(add));fireEvent.click(add);fireEvent.click(await screen.findByRole('button',{name:'Remo'}));await waitFor(()=>expect(document.activeElement).toBe(add));fireEvent.click(screen.getByRole('button',{name:'Continuar a objetivos'}));for(const name of ['Series de Press banca','Repeticiones de Press banca','Notas de Press banca'])expect(screen.getByLabelText(name)).toBeTruthy();
 for(const control of screen.getAllByRole('button'))expect(control.getAttribute('aria-label')||control.textContent?.trim()).toBeTruthy();
});
