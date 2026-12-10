import {render,screen,waitFor,act,fireEvent} from '@testing-library/react';
import {test,expect,vi,afterEach} from 'vitest';
import {ProfileProvider,useProfile,useUnits} from '../app/account/ProfileProvider';
import {account,type Profile} from '../app/account/api';
import {SessionGuard} from '../app/auth/SessionGuard';
import {auth} from '../app/auth/api';
const router={replace:vi.fn()};const route=vi.hoisted(()=>({path:'/app/hoy'}));vi.mock('next/navigation',()=>({useRouter:()=>router,usePathname:()=>route.path,useSearchParams:()=>new URLSearchParams()}));
const profile:Profile={display_name:'Ana',timezone:'Europe/Madrid',units:'lb',theme:'dark',locale:'es-ES'};
afterEach(()=>{vi.restoreAllMocks();route.path='/app/hoy';});
function Probe(){const {profile,load,clear}=useProfile();return <><span>{profile?.display_name} {useUnits()}</span><button onClick={()=>void load()}>Load</button><button onClick={clear}>Clear</button></>;}
test('profile_survives_route_changes_and_theme_resets_on_unmount',async()=>{vi.spyOn(account,'profile').mockResolvedValue(profile);vi.spyOn(auth,'me').mockResolvedValue({id:'1',email:'a@b.es',display_name:'Ana',onboarded:true});const view=render(<ProfileProvider><SessionGuard><Probe/></SessionGuard></ProfileProvider>);await screen.findByText('Ana lb');expect(document.documentElement.classList.contains('dark')).toBe(true);expect(auth.me).toHaveBeenCalledTimes(1);route.path='/app/progreso';view.rerender(<ProfileProvider><SessionGuard><Probe/></SessionGuard></ProfileProvider>);await screen.findByText('Ana lb');expect(auth.me).toHaveBeenCalledTimes(2);expect(account.profile).toHaveBeenCalledTimes(1);view.unmount();expect(document.documentElement.classList.contains('light')).toBe(false);expect(document.documentElement.classList.contains('dark')).toBe(false);});
test('clear_invalidates_pending_load_and_deduplicates_calls',async()=>{let resolve!:(p:Profile)=>void;vi.spyOn(account,'profile').mockReturnValue(new Promise(r=>resolve=r));render(<ProfileProvider><Probe/></ProfileProvider>);fireEvent.click(screen.getByText('Load'));fireEvent.click(screen.getByText('Load'));expect(account.profile).toHaveBeenCalledTimes(1);fireEvent.click(screen.getByText('Clear'));await act(async()=>resolve(profile));expect(screen.queryByText('Ana lb')).toBeNull();expect(document.documentElement.classList.contains('light')).toBe(false);expect(document.documentElement.classList.contains('dark')).toBe(false);});
test('bare_profile_context_is_inert',()=>{render(<Probe/>);expect(screen.queryByText('Ana lb')).toBeNull();fireEvent.click(screen.getByText('Clear'));});
