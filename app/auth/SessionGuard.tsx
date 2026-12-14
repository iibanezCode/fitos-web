'use client';
import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {useRouter,usePathname,useSearchParams} from 'next/navigation';
import {auth,type Member} from './api';
import {useProfile} from '../account/ProfileProvider';
import {Button,Callout,Skeleton} from '../ui';
import './auth.css';
const MemberContext=createContext<Member|null>(null);
export const useMember=()=>useContext(MemberContext);
// The first check hides the content until the session is confirmed. After that, every move
// checks the session again in the background while the shell and the screen stay mounted
// (NAV-R02): only a 401 leaves, to log in with the screen as next.
export function SessionGuard({children}:{children:ReactNode}){
 const[state,setState]=useState<{status:'loading'|'ready'|'error';member?:Member}>({status:'loading'});
 const generation=useRef(0);const router=useRouter(),pathname=usePathname(),search=useSearchParams();const query=search.toString(),key=pathname+(query?'?'+query:'');
 const {load,clear}=useProfile();
 const check=useCallback(async()=>{
  const id=++generation.current;setState(current=>current.status==='ready'?current:{status:'loading'});
  try{
   const member=await auth.me();if(id!==generation.current)return;
   if(member.onboarded===false){clear();router.replace('/onboarding');return;}
   if(member.onboarded===true)void load();
   setState({status:'ready',member});
  }catch(e){if(id!==generation.current)return;if((e as {status?:number})?.status===401){clear();router.replace('/login?next='+encodeURIComponent(key));}else if((e as {code?:string})?.code==='not_a_member'){clear();router.replace('/pro/clientes');}else setState(current=>current.status==='ready'?current:{status:'error'});}
 },[router,key,load,clear]);
 useEffect(()=>{void check();return()=>{generation.current++;};},[check]);
 if(state.status==='loading')return <Skeleton variant="page" label="Comprobando tu sesión…"/>;
 if(state.status==='error')return <div className="auth-guard"><Callout tone="error" alert title="No se ha podido comprobar tu sesión." actions={<Button variant="primary" onClick={()=>void check()}>Volver a intentar</Button>}/></div>;
 return <MemberContext.Provider value={state.member ?? null}>{children}</MemberContext.Provider>;
}
