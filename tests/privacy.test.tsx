import {render,screen} from '@testing-library/react';
import {test,expect,vi} from 'vitest';
import {DataPrivacy} from '../app/account/DataPrivacy';
vi.mock('next/navigation',()=>({usePathname:()=>'/app/ajustes/datos'}));
test('unavailable_entries_say_so',()=>{render(<DataPrivacy/>);expect(screen.getAllByText('Todavía no disponible')).toHaveLength(4);for(const label of ['Exportar mis datos','Eliminar mi cuenta','Auditoría','Resumen de privacidad']){const row=screen.getByText(label).parentElement!;expect(row.getAttribute('aria-disabled')).toBe('true');expect(row.querySelector('a,button,input')).toBeNull();}expect(screen.getAllByRole('link')).toHaveLength(3);expect(screen.getByRole('link',{name:'← Volver a Ajustes'}).getAttribute('href')).toBe('/app/ajustes');});
