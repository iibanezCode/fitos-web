vi.mock('next/navigation',()=>({useRouter:()=>({push:vi.fn()})}));
import {afterEach,expect,test,vi} from 'vitest';
import {fireEvent,render,screen,waitFor,cleanup} from '@testing-library/react';
import {routines,RoutineError} from '../app/routines/api';
import {RoutineList} from '../app/routines/RoutineList';
import {RoutineDetail} from '../app/routines/RoutineDetail';
afterEach(()=>vi.restoreAllMocks());
test('list_shows_routines_in_server_order_with_empty_and_error_states',async()=>{
 const list=vi.spyOn(routines,'list').mockResolvedValue([{id:'b',name:'Zeta',exercise_count:2,last_performed_at:null},{id:'a',name:'Alfa',exercise_count:1,last_performed_at:'2026-12-01'}]);
 render(<RoutineList/>);expect(screen.getByRole('status').textContent).toContain('Cargando');await screen.findByText('Zeta');expect(screen.getAllByRole('heading',{level:3}).map(e=>e.textContent)).toEqual(['Zeta','Alfa']);expect(screen.getByText(/Sin realizar/)).toBeTruthy();cleanup();
 list.mockResolvedValue([]);render(<RoutineList/>);expect(await screen.findByText('Crea tu primera rutina')).toBeTruthy();cleanup();
 list.mockRejectedValueOnce(new Error()).mockResolvedValueOnce([]);render(<RoutineList/>);await screen.findByRole('alert');fireEvent.click(screen.getByRole('button',{name:'Volver a cargar'}));expect(await screen.findByText('Crea tu primera rutina')).toBeTruthy();
});
test('expired session and missing routine have recovery links',async()=>{
 vi.spyOn(routines,'list').mockRejectedValue(new RoutineError('expired',401));render(<RoutineList/>);expect(await screen.findByText('Tu sesión ha caducado')).toBeTruthy();expect(screen.getByRole('link',{name:'Iniciar sesión'}).getAttribute('href')).toBe('/login');cleanup();
 vi.spyOn(routines,'get').mockRejectedValue(new RoutineError('not_found',404));render(<RoutineDetail id="r"/>);expect(await screen.findByText('Rutina no encontrada')).toBeTruthy();expect(screen.getByRole('link',{name:'Volver a rutinas'})).toBeTruthy();
});
test('detail keeps exercise order targets and notes and can retry',async()=>{
 const get=vi.spyOn(routines,'get').mockRejectedValueOnce(new Error()).mockResolvedValueOnce({id:'r',name:'Fuerza',notes:'Rutina de lunes',exercises:[{exercise_id:'b',name:'Remo',target_sets:4,target_reps:12,notes:'Despacio'},{exercise_id:'a',name:'Press',target_sets:3,target_reps:8}]});
 render(<RoutineDetail id="r"/>);fireEvent.click(await screen.findByRole('button',{name:'Volver a cargar'}));await screen.findByText('Rutina de lunes');expect(screen.getAllByRole('heading',{level:2}).map(e=>e.textContent)).toEqual(['Remo','Press']);expect(screen.getByText('4 series · 12 repeticiones')).toBeTruthy();expect(screen.getByText('Despacio')).toBeTruthy();await waitFor(()=>expect(get).toHaveBeenCalledTimes(2));
});
