'use client';
import {useCallback,useEffect,useRef,useState,type ReactNode} from 'react';
import {useRouter,usePathname,useSearchParams} from 'next/navigation';
import {auth,AuthError} from './api';
export function SessionGuard({children}:{children:ReactNode}){
 const[state,setState]=useState<{status:'loading'|'ready'|'error';key:string}>({status:'loading',key:''});const generation=useRef(0);const router=useRouter(),pathname=usePathname(),search=useSearchParams();const query=search.toString(),key=pathname+(query?'?'+query:'');
 const check=useCallback(async()=>{const id=++generation.current;setState({status:'loading',key});try{await auth.me();if(id===generation.current)setState({status:'ready',key});}catch(e){if(id!==generation.current)return;if(e instanceof AuthError&&e.status===401){router.replace('/login?next='+encodeURIComponent(key));}else setState({status:'error',key});}},[router,key]);
 useEffect(()=>{void check();return()=>{generation.current++;};},[check]);
 if(state.key!==key||state.status==='loading')return <p role="status">Comprobando tu sesión…</p>;if(state.status==='error')return <div role="alert"><p>No se ha podido comprobar tu sesión.</p><button onClick={()=>void check()}>Volver a intentar</button></div>;return <>{children}</>;
}
