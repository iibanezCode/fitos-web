import React from 'react';
import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import {test,expect,vi,beforeEach,afterEach} from 'vitest';
import {Onboarding} from '../app/account/Onboarding';
import {WeightField} from '../app/account/WeightField';
import {Security} from '../app/account/Security';
import {auth} from '../app/auth/api';
import {account,AccountError,type Profile} from '../app/account/api';
import {toKg,fromKg,formatWeight} from '../app/account/units';
import {parseDecimal} from '../app/shared/decimal';
const router={replace:vi.fn()};vi.mock('next/navigation',()=>({useRouter:()=>router,usePathname:()=>'/app/ajustes/seguridad'}));
const profile:Profile={display_name:'Ana',timezone:'Europe/Madrid',units:'kg',locale:'es-ES',theme:'light'};
const member={id:'1',email:'ana@example.com',display_name:null,onboarded:false};
beforeEach(()=>vi.clearAllMocks());afterEach(()=>vi.restoreAllMocks());
async function saveName(){fireEvent.change(await screen.findByLabelText('Nombre visible'),{target:{value:' Ana '}});fireEvent.click(screen.getByText('Continuar a Hoy'));await screen.findByText('Todo listo');}
test('saving_the_display_name_completes_onboarding',async()=>{vi.spyOn(auth,'me').mockResolvedValueOnce(member).mockResolvedValueOnce({...member,display_name:'Ana',onboarded:true});vi.spyOn(account,'saveProfile').mockResolvedValue(profile);render(React.createElement(Onboarding));await saveName();expect(account.saveProfile).toHaveBeenCalledWith(expect.objectContaining({display_name:'Ana',units:'kg'}));expect(auth.me).toHaveBeenCalledTimes(2);expect(router.replace).toHaveBeenCalledWith('/app/hoy');expect(screen.getByRole('link',{name:'Ir a Hoy'})).toBeTruthy();});
test('a_missing_or_invalid_browser_zone_falls_back_to_madrid',async()=>{
 vi.spyOn(auth,'me').mockResolvedValue(member);vi.spyOn(account,'saveProfile').mockResolvedValue(profile);
 const original=Intl.DateTimeFormat;const spy=vi.spyOn(Intl,'DateTimeFormat');
 for(const zone of ['', 'Mars/Base','+01:00','EST','utc',null,'Europe/Paris','UTC']){
  spy.mockImplementation((()=>{if(zone===null)throw new Error('zone');return {resolvedOptions:()=>({timeZone:zone})};}) as typeof Intl.DateTimeFormat);
  render(React.createElement(Onboarding));await saveName();expect(account.saveProfile).toHaveBeenLastCalledWith({display_name:'Ana',units:'kg',timezone:zone==='Europe/Paris'||zone==='UTC'?zone:'Europe/Madrid'});cleanup();
 }
 spy.mockImplementation(original);spy.mockImplementation((()=>({resolvedOptions:()=>({timeZone:'Europe/Paris'})})) as typeof Intl.DateTimeFormat);
 vi.mocked(account.saveProfile).mockClear().mockRejectedValueOnce(new AccountError('invalid_timezone',422)).mockResolvedValueOnce(profile);
 render(React.createElement(Onboarding));await saveName();expect(account.saveProfile).toHaveBeenCalledTimes(2);expect(account.saveProfile).toHaveBeenLastCalledWith({display_name:'Ana',units:'kg',timezone:'Europe/Madrid'});
});
test('pounds_are_shown_and_kilograms_stored',()=>{const onChange=vi.fn();const view=render(React.createElement(WeightField,{value:0,unit:'lb',onChange}));fireEvent.change(screen.getByLabelText('Peso (lb)'),{target:{value:'45'}});expect(onChange).toHaveBeenCalledWith(20.412);view.rerender(React.createElement(WeightField,{value:20.412,unit:'lb',onChange}));expect((screen.getByLabelText('Peso (lb)') as HTMLInputElement).value).toBe('45');expect(formatWeight(20.412,'lb')).toBe('45 lb');expect(toKg(20.41,'kg')).toBe(20.41);expect(fromKg(20.41,'lb')).toBeCloseTo(45,1);});
test('weights_and_volumes_use_the_decimal_comma',()=>{
 const kg=[[83.8,'83,8 kg'],[80,'80 kg'],[5837,'5837 kg'],[16716,'16.716 kg'],[29961.3,'29.961,3 kg']] as const;
 for(const [value,text] of kg){expect(formatWeight(value,'kg')).toBe(text);expect(formatWeight(value,'kg')).not.toMatch(/\d\.\d{1,2}\s/);}
 expect(formatWeight(83.8,'lb')).toBe('184,7 lb');expect(formatWeight(80,'lb')).toBe('176,4 lb');
 for(const value of [83.8,80,5837,16716,29961.3])expect(formatWeight(value,'lb')).toMatch(/^\d{1,3}(\.\d{3})*(,\d)? lb$/);
 expect(formatWeight(82.25,'kg')).toBe('82,3 kg');
});
test('changing_the_password_revokes_the_other_sessions',async()=>{vi.spyOn(account,'sessions').mockResolvedValueOnce([{id:'1',device:'Este navegador',created_at:'2026-12-01',current:true},{id:'2',device:'Otro navegador',created_at:'2026-12-01',current:false}]).mockResolvedValueOnce([{id:'1',device:'Este navegador',created_at:'2026-12-01',current:true}]);vi.spyOn(account,'password').mockResolvedValue();render(React.createElement(Security));await screen.findByText('Otro navegador');fireEvent.change(screen.getByLabelText('Contraseña actual'),{target:{value:'old-password'}});fireEvent.change(screen.getByLabelText('Nueva contraseña'),{target:{value:'new-password'}});fireEvent.click(screen.getByRole('button',{name:'Cambiar contraseña'}));await screen.findByText('Contraseña cambiada. Las otras sesiones se han cerrado.');await waitFor(()=>expect(screen.queryByText('Otro navegador')).toBeNull());expect(account.password).toHaveBeenCalledWith('old-password','new-password');expect(screen.getByText('Esta sesión')).toBeTruthy();expect((screen.getByLabelText('Nueva contraseña') as HTMLInputElement).value).toBe('');expect(router.replace).not.toHaveBeenCalled();});
test('the_shared_parser_accepts_comma_and_point',()=>{
 expect(parseDecimal('52,5')).toBe(52.5);expect(parseDecimal('52.5')).toBe(52.5);expect(parseDecimal(' 52,5 ')).toBe(52.5);
 expect(parseDecimal('52,')).toBe(52);expect(parseDecimal('1.234,5')).toBe(1234.5);
 expect(parseDecimal('5,2,1')).toBeNull();expect(parseDecimal('abc')).toBeNull();expect(parseDecimal('')).toBeNull();expect(parseDecimal('-3')).toBeNull();
});
