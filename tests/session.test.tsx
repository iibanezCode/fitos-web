import {render,screen,waitFor} from '@testing-library/react';
import {expect,test,vi} from 'vitest';
import {SessionGuard} from '../app/auth/SessionGuard';
import {auth} from '../app/auth/api';
const router={replace:vi.fn()};vi.mock('next/navigation',()=>({useRouter:()=>router,usePathname:()=>'/app/hoy',useSearchParams:()=>new URLSearchParams()}));
test('guard_hides_shell_until_session_confirmed',async()=>{let resolve!:(x:{id:string,email:string,display_name:null,onboarded:boolean})=>void;vi.spyOn(auth,'me').mockReturnValueOnce(new Promise(r=>{resolve=r;}));render(<SessionGuard><span>Contenido privado</span></SessionGuard>);expect(screen.queryByText('Contenido privado')).toBeNull();resolve({id:'1',email:'a@b.es',display_name:null,onboarded:false});await waitFor(()=>expect(screen.getByText('Contenido privado')).toBeTruthy());});
