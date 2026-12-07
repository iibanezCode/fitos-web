import {render,screen,fireEvent} from '@testing-library/react';
import {expect,test,vi} from 'vitest';
import {RegisterForm} from '../app/auth/RegisterForm';
import {auth,AuthError} from '../app/auth/api';
test('short_password_shows_server_error',async()=>{vi.spyOn(auth,'register').mockRejectedValueOnce(new AuthError('password_too_short',422));render(<RegisterForm/>);fireEvent.change(screen.getByLabelText('Correo electrónico'),{target:{value:'ana@example.com'}});fireEvent.change(screen.getByLabelText('Contraseña'),{target:{value:'abcdefghijk'}});fireEvent.click(screen.getByRole('button',{name:'Crear cuenta'}));expect(await screen.findByText('La contraseña debe tener al menos 12 caracteres.')).toBeTruthy();expect(auth.register).toHaveBeenCalledWith('ana@example.com','abcdefghijk');});
