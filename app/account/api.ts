export type Unit = 'kg' | 'lb';
export type Profile = {display_name:string; timezone:string; units:Unit; locale:'es-ES'; theme:'light'|'dark'};
export type ProfileInput = Pick<Profile,'display_name'|'timezone'|'units'>;
export type Session = {id:string; device:string; created_at:string; current:boolean};
export class AccountError extends Error {
 constructor(public code:string, public status=0) {super(code);}
}
async function call<T>(path:string, method='GET', data?:object, readBody=true):Promise<T> {
 const headers:Record<string,string> = {};
 if (data !== undefined) headers['Content-Type']='application/json';
 if (method !== 'GET') {
  const cookie=document.cookie.split(';').map(s=>s.trim()).find(s=>s.startsWith('fitos_csrf='));
  if(cookie) {try {headers['X-CSRF-Token']=decodeURIComponent(cookie.slice(11));} catch { /* malformed cookie */ }}
 }
 let response:Response;
 try {response=await fetch('/api/me/'+path,{method,headers,credentials:'same-origin',cache:'no-store',...(data!==undefined?{body:JSON.stringify(data)}:{})});}
 catch {throw new AccountError('network_error');}
 if(!response.ok) {
  let code='unexpected_error';
  try {code=(await response.json()).error?.code || code;} catch { /* non-JSON error */ }
  throw new AccountError(code,response.status);
 }
 if(response.status===204 || !readBody)return undefined as T;
 try {return await response.json() as T;}catch {throw new AccountError('unexpected_error',response.status);}
}
export const account = {
 profile:()=>call<Profile>('profile'),
 saveProfile:async(data:ProfileInput)=>{const body=await call<Profile|{profile:Profile}>('profile','PUT',data);return 'profile' in body?body.profile:body;},
 preferences:async(theme:Profile['theme'])=>{await call('preferences','PUT',{theme},false);return account.profile();},
 password:(current_password:string,new_password:string)=>call<void>('password','POST',{current_password,new_password}),
 sessions:()=>call<Session[]>('sessions'),
 revoke:(id:string)=>call<void>('sessions/'+encodeURIComponent(id),'DELETE'),
};
export function accountMessage(error:unknown) {
 if(error instanceof AccountError && error.status===401)return 'Tu sesión ha caducado';
 if(error instanceof AccountError && error.code==='csrf_failed')return 'No se ha podido validar la solicitud. Recarga la página e inténtalo de nuevo.';
 if(error instanceof AccountError && error.code==='network_error')return 'Comprueba tu conexión e inténtalo de nuevo.';
 return 'No se ha podido completar la solicitud. Inténtalo de nuevo.';
}
