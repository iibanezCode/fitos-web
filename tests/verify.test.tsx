import {render,screen,fireEvent} from '@testing-library/react';
import {expect,test,vi} from 'vitest';
import {VerifyEmail} from '../app/auth/VerifyEmail';
import {auth,AuthError} from '../app/auth/api';
test('expired_verification_offers_resend',async()=>{window.history.replaceState({},'', '/verify-email?token=expired');vi.spyOn(auth,'verify').mockRejectedValueOnce(new AuthError('token_expired_or_used',410));const resend=vi.spyOn(auth,'resend').mockResolvedValueOnce({status:'check_email'});render(<VerifyEmail/>);expect(await screen.findByText('Este enlace ya no sirve')).toBeTruthy();expect(window.location.search).toBe('');fireEvent.change(screen.getByLabelText('Correo electrónico'),{target:{value:'ana@example.com'}});fireEvent.click(screen.getByRole('button',{name:'Reenviar enlace'}));expect(await screen.findByText('Si podemos procesar la solicitud, recibirás un nuevo enlace.')).toBeTruthy();expect(resend).toHaveBeenCalledWith('ana@example.com');});
