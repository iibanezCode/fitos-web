'use client';
import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {useRouter,usePathname,useSearchParams} from 'next/navigation';
import {auth,type Member} from './api';
import {useProfile} from '../account/ProfileProvider';
const MemberContext=createContext<Member|null>(null);
export const useMember=()=>useContext(MemberContext);
export function SessionGuard({children}:{children:ReactNode}){
 const[state,setState]=useState<{status:'loading'|'ready'|'error';key:string;member?:Member}>({status:'loading',key:''});
 const generation=useRef(0);const router=useRouter(),pathname=usePathname(),search=useSearchParams();const query=search.toString(),key=pathname+(query?'?'+query:'');
 const {load,clear}=useProfile();
 const check=useCallback(async()=>{
  const id=++generation.current;setState({status:'loading',key});
  try{
   const member=await auth.me();if(id!==generation.current)return;
   if(member.onboarded===false){clear();router.replace('/onboarding');return;}
   if(member.onboarded===true)void load();
   setState({status:'ready',key,member});
  }catch(e){if(id!==generation.current)return;if((e as {status?:number})?.status===401){clear();router.replace('/login?next='+encodeURIComponent(key));}else setState({status:'error',key});}
 },[router,key,load,clear]);
 useEffect(()=>{void check();return()=>{generation.current++;};},[check]);
 if(state.key!==key||state.status==='loading')return <p role="status">Comprobando tu sesión…</p>;
 if(state.status==='error')return <div role="alert"><p>No se ha podido comprobar tu sesión.</p><button onClick={()=>void check()}>Volver a intentar</button></div>;
 return <MemberContext.Provider value={state.member ?? null}>{children}</MemberContext.Provider>;
}
