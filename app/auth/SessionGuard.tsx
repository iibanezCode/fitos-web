'use client';
import {useCallback,useEffect,useState,type ReactNode} from 'react';
import {useRouter,usePathname,useSearchParams} from 'next/navigation';
import {auth,AuthError} from './api';
export function SessionGuard({children}:{children:ReactNode}){const[state,setState]=useState<'loading'|'ready'|'error'>('loading');const router=useRouter(),pathname=usePathname(),search=useSearchParams();const query=search.toString();
 const check=useCallback(async()=>{setState('loading');try{await auth.me();setState('ready');}catch(e){if(e instanceof AuthError&&e.status===401){router.replace('/login?next='+encodeURIComponent(pathname+(query?'?'+query:'')));}else setState('error');}},[router,pathname,query]);
 useEffect(()=>{void check();},[check]);
 if(state==='loading')return <p role="status">Comprobando tu sesión…</p>;if(state==='error')return <div role="alert"><p>No se ha podido comprobar tu sesión.</p><button onClick={()=>void check()}>Volver a intentar</button></div>;return <>{children}</>;
}
