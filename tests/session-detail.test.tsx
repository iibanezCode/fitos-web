import {afterEach,expect,test,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {history,HistoryError} from '../app/history/api';
import {SessionDetail} from '../app/history/SessionDetail';
const replace=vi.fn();vi.mock('next/navigation',()=>({useRouter:()=>({replace})}));
vi.mock('../app/account/ProfileProvider',()=>({useProfile:()=>({status:'ready',profile:{timezone:'Europe/Madrid',units:'kg'}}),useUnits:()=> 'kg'}));
const session={id:'a',started_at:'2026-12-07T10:00:00Z',routine_name:'Fuerza',duration_s:120,exercises:[{exercise_id:'press',name:'Press',notes:'Despacio',volume_kg:200,sets:[{weight_kg:25,reps:8}]}]};
afterEach(()=>{vi.restoreAllMocks();replace.mockClear();cleanup();});
test('detail_shows_sets_notes_and_not_available_state',async()=>{
 vi.spyOn(history,'get').mockResolvedValueOnce(session).mockRejectedValueOnce(new HistoryError('not_found',404));render(<SessionDetail id="a"/>);expect(await screen.findByText('Despacio')).toBeTruthy();expect(screen.getByText(/Serie 1:/)).toBeTruthy();expect(screen.queryByTestId('focused-flow')).toBeNull();cleanup();render(<SessionDetail id="missing"/>);expect(await screen.findByText('Sesión no disponible')).toBeTruthy();expect(screen.getByRole('link',{name:'Volver a sesiones'})).toBeTruthy();
});
test('detail_can_retry_failure',async()=>{vi.spyOn(history,'get').mockRejectedValueOnce(new Error()).mockResolvedValueOnce(session);render(<SessionDetail id="a"/>);fireEvent.click(await screen.findByRole('button',{name:'Volver a cargar'}));expect(await screen.findByText('Despacio')).toBeTruthy();});
test('delete_keeps_dialog_after_failure_and_handles_missing',async()=>{
 vi.spyOn(history,'get').mockResolvedValue(session);const remove=vi.spyOn(history,'remove').mockRejectedValueOnce(new Error()).mockRejectedValueOnce(new HistoryError('not_found',404));render(<SessionDetail id="a"/>);fireEvent.click(await screen.findByRole('button',{name:'Eliminar sesión'}));fireEvent.click(screen.getByRole('dialog').querySelector('button:last-of-type')!);await screen.findByRole('alert');expect(screen.getByRole('dialog')).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Reintentar eliminación'}));await waitFor(()=>expect(replace).toHaveBeenCalledWith('/app/entreno?segmento=sesiones'));expect(remove).toHaveBeenCalledTimes(2);
});
