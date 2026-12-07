import {render,screen} from '@testing-library/react';
import {expect,test} from 'vitest';
import {ForgotPassword} from '../app/auth/ForgotPassword';
test('auth_forms_have_accessible_feedback',()=>{render(<ForgotPassword/>);expect(screen.getByLabelText('Correo electrónico')).toBeTruthy();expect(screen.getByRole('alert')).toBeTruthy();expect(screen.getByRole('button',{name:'Enviar instrucciones'})).toBeTruthy();});
