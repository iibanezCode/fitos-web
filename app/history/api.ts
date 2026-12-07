import type {SessionDetailData,SessionPage} from './types';
export class HistoryError extends Error {constructor(public code:string,public status=0){super(code);}}
async function call<T>(path:string,method='GET'):Promise<T> {
 const headers:Record<string,string>={};
 if(method!=='GET') {
  const cookie=document.cookie.split(';').map(s=>s.trim()).find(s=>s.startsWith('fitos_csrf='));
  if(cookie)try{headers['X-CSRF-Token']=decodeURIComponent(cookie.slice(11));}catch{/* malformed cookie */}
 }
 let response:Response;
 try{response=await fetch('/api/sessions'+path,{method,headers,credentials:'same-origin',cache:'no-store'});}catch{throw new HistoryError('network_error');}
 if(response.status===204)return undefined as T;
 let body:unknown;
 try{body=await response.json();}catch{throw new HistoryError('unexpected_error',response.status);}
 if(!response.ok){const value=body as {error?:{code?:string}|string;code?:string}|null;throw new HistoryError(typeof value?.error==='object'?value.error?.code||'unexpected_error':value?.code||value?.error||'unexpected_error',response.status);}
 return body as T;
}
export const history={
 list:async(cursor?:string):Promise<SessionPage>=>{const page=await call<SessionPage>(cursor===undefined?'':'?cursor='+encodeURIComponent(cursor));if(!page||!Array.isArray(page.items)||!('next_cursor' in page))throw new HistoryError('unexpected_error');return page;},
 get:async(id:string):Promise<SessionDetailData>=>{const body=await call<{session:SessionDetailData}>('/'+encodeURIComponent(id));if(!body?.session||!Array.isArray(body.session.exercises))throw new HistoryError('unexpected_error');return body.session;},
 remove:async(id:string):Promise<void>=>{await call<void>('/'+encodeURIComponent(id),'DELETE');},
};
export function historyMessage(error:unknown):string {
 if(error instanceof HistoryError){
  if(error.status===401)return 'Tu sesión ha caducado';
  if(error.status===404)return 'Sesión no disponible';
  if(error.code==='csrf_failed')return 'No se ha podido validar la solicitud. Recarga la página e inténtalo de nuevo.';
  if(error.code==='network_error')return 'Comprueba tu conexión e inténtalo de nuevo.';
 }
 return 'No se ha podido completar la solicitud. Inténtalo de nuevo.';
}
