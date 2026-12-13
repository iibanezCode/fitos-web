import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import {test,expect,vi,afterEach} from 'vitest';
import Page from '../app/app/ajustes/page';
import {ProfileProvider,useProfile} from '../app/account/ProfileProvider';
import {account,AccountError} from '../app/account/api';
vi.mock('next/navigation',()=>({usePathname:()=>'/app/ajustes',useRouter:()=>({push:vi.fn(),replace:vi.fn(),refresh:vi.fn()})}));afterEach(()=>vi.restoreAllMocks());
function Load(){const {load}=useProfile();return <button onClick={()=>void load()}>Load</button>;}
test('ajustes_menu_lists_only_built_sections',()=>{render(<Page/>);expect(screen.getAllByRole('link').map(a=>[a.textContent?.replace('→',''),a.getAttribute('href')])).toEqual([['Perfil','/app/ajustes/perfil'],['Preferencias','/app/ajustes/preferencias'],['Seguridad y sesiones','/app/ajustes/seguridad'],['Datos y privacidad','/app/ajustes/datos']]);});
test('profile_error_keeps_navigation_and_retry',async()=>{vi.spyOn(account,'profile').mockRejectedValueOnce(new AccountError('network_error')).mockResolvedValueOnce({display_name:'Ana',timezone:'Europe/Madrid',units:'kg',locale:'es-ES',theme:'light'});render(<ProfileProvider><Load/><Page/></ProfileProvider>);fireEvent.click(screen.getByText('Load'));fireEvent.click(await screen.findByText('Volver a cargar ajustes'));await screen.findByText('Ana');expect(screen.getAllByRole('link')).toHaveLength(4);});
