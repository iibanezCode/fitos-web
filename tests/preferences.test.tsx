import {useEffect} from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import {test,expect,vi,afterEach} from 'vitest';
import {Preferences} from '../app/account/Preferences';
import {ProfileProvider,useProfile} from '../app/account/ProfileProvider';
import {account,AccountError,type Profile} from '../app/account/api';
vi.mock('next/navigation',()=>({usePathname:()=>'/app/ajustes/preferencias'}));
const profile:Profile={display_name:'Ana',timezone:'Europe/Madrid',units:'kg',locale:'es-ES',theme:'light'};
afterEach(()=>vi.restoreAllMocks());
function Seed({stored=profile}:{stored?:Profile}){const {update}=useProfile();useEffect(()=>update(stored),[stored,update]);return null;}
test('dark_theme_choice_is_saved_and_applied',async()=>{const f=vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(new Response(JSON.stringify({...profile,theme:'dark'}))).mockResolvedValueOnce(new Response(JSON.stringify({...profile,theme:'dark'})));const view=render(<ProfileProvider><Seed/><Preferences/></ProfileProvider>);fireEvent.click(screen.getByLabelText('Oscuro'));fireEvent.click(screen.getByText('Guardar preferencias'));await screen.findByText('Preferencias guardadas');expect(JSON.parse(f.mock.calls[0][1]!.body as string)).toEqual({theme:'dark'});expect(document.documentElement.classList.contains('dark')).toBe(true);view.unmount();render(<ProfileProvider><Seed stored={{...profile,theme:'dark'}}/><Preferences/></ProfileProvider>);expect(document.documentElement.classList.contains('dark')).toBe(true);expect((screen.getByLabelText('Oscuro') as HTMLInputElement).checked).toBe(true);});
test('failed_save_keeps_previous_theme',async()=>{vi.spyOn(account,'preferences').mockRejectedValue(new AccountError('network_error'));render(<ProfileProvider><Seed/><Preferences/></ProfileProvider>);fireEvent.click(screen.getByLabelText('Oscuro'));fireEvent.click(screen.getByText('Guardar preferencias'));await screen.findByRole('alert');expect(document.documentElement.classList.contains('light')).toBe(true);expect(screen.getByText('Idioma: Español')).toBeTruthy();});
