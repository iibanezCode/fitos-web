import {afterEach,expect,test,vi} from 'vitest';
import {createElement} from 'react';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {history} from '../app/history/api';
import {SessionHistory} from '../app/history/SessionHistory';
import {SessionDetail} from '../app/history/SessionDetail';
import {WeekProgress} from '../app/progress/WeekProgress';
import {progress} from '../app/progress/api';
const replace=vi.fn();vi.mock('next/navigation',()=>({useRouter:()=>({replace})}));
vi.mock('../app/account/ProfileProvider',()=>({useProfile:()=>({status:'ready',profile:{timezone:'Europe/Madrid',units:'kg'}}),useUnits:()=> 'kg'}));
afterEach(()=>{vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();replace.mockClear();document.cookie='fitos_csrf=; Max-Age=0';cleanup();});
test('finished_sessions_are_listed_newest_first',async()=>{
 vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(new Date('2026-12-09T10:00:00Z'));
 const first={id:'new',started_at:'2026-12-07T10:00:00Z',routine_name:'Nueva',duration_s:90,sets:4,volume_kg:300};
 const second={id:'old',started_at:'2026-11-30T10:00:00Z',routine_name:'Vieja',duration_s:60,sets:2,volume_kg:100};
 const list=vi.spyOn(history,'list').mockResolvedValueOnce({items:[first],next_cursor:'page 2'}).mockResolvedValueOnce({items:[second],next_cursor:null});
 render(createElement(SessionHistory));expect(await screen.findByText('Nueva')).toBeTruthy();expect(screen.getByText('4 series · 300 kg')).toBeTruthy();expect(screen.getByText(/1:30/)).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'Cargar más'}));await screen.findByText('Vieja');
 expect(list).toHaveBeenNthCalledWith(2,'page 2');expect(screen.getAllByRole('heading',{level:4}).map(node=>node.textContent)).toEqual(['Nueva','Vieja']);expect(screen.getByText('2 series · 100 kg')).toBeTruthy();expect(screen.getAllByRole('heading',{level:3}).map(node=>node.textContent)).toEqual(['Esta semana','Semana pasada']);expect(screen.queryByRole('button',{name:'Cargar más'})).toBeNull();
});
test('deleting_a_session_needs_confirmation',async()=>{
 vi.spyOn(history,'get').mockResolvedValue({id:'s',started_at:'2026-12-07T10:00:00Z',routine_name:'Fuerza',duration_s:60,exercises:[]});
 document.cookie='fitos_csrf=token%20csrf';const fetcher=vi.fn().mockResolvedValue(new Response(null,{status:204}));vi.stubGlobal('fetch',fetcher);
 render(createElement(SessionDetail,{id:'s'}));const trigger=await screen.findByRole('button',{name:'Eliminar sesión'});trigger.focus();fireEvent.click(trigger);expect(fetcher).not.toHaveBeenCalled();expect(screen.getByRole('button',{name:'Cancelar'})).toBe(document.activeElement);
 fireEvent.click(screen.getByRole('button',{name:'Cancelar'}));expect(trigger).toBe(document.activeElement);expect(fetcher).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Eliminar sesión'}));fireEvent.keyDown(screen.getByRole('dialog'),{key:'Escape'});expect(trigger).toBe(document.activeElement);expect(fetcher).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Eliminar sesión'}));fireEvent.click(screen.getByRole('dialog').querySelector('button:last-of-type')!);
 await waitFor(()=>expect(fetcher).toHaveBeenCalledTimes(1));expect(fetcher.mock.calls[0][0]).toBe('/api/sessions/s');expect(fetcher.mock.calls[0][1]).toMatchObject({method:'DELETE',credentials:'same-origin',cache:'no-store',headers:{'X-CSRF-Token':'token csrf'}});expect(replace).toHaveBeenCalledWith('/app/entreno?segmento=sesiones');
});
test('the_weekly_figures_count_the_week_s_sessions',async()=>{
 const call=vi.spyOn(progress,'week').mockResolvedValue({week_start:'2026-12-07',week_end:'2026-12-13',sessions:3,volume_kg:150});vi.spyOn(progress,'target').mockRejectedValue(new Error('offline'));render(createElement(WeekProgress));
 expect(await screen.findByText('150 kg')).toBeTruthy();expect(screen.getByText('3')).toBeTruthy();expect(call).toHaveBeenCalledTimes(1);expect(screen.queryByText(/objetivo|racha/i)).toBeNull();
});
