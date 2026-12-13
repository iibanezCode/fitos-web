'use client';
import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {account,type Profile} from './api';
import {rememberTheme} from '../design/theme';
type State={profile:Profile|null;status:'idle'|'loading'|'ready'|'error';error?:unknown};
type Store=State & {load:()=>Promise<void>;reload:()=>Promise<void>;update:(profile:Profile)=>void;clear:()=>void};
const noop=async()=>{};
const Context=createContext<Store>({profile:null,status:'idle',load:noop,reload:noop,update:()=>{},clear:()=>{}});
// The saved theme (ACC-R03) goes on <html> as a class and becomes the browser's last choice;
// clearing it leaves the cookie theme painted by the root layout's script (NAV-R05).
function theme(value?:Profile['theme']){const root=document.documentElement.classList;root.toggle('dark',value==='dark');root.toggle('light',value==='light');if(value)rememberTheme(value);}
export function ProfileProvider({children}:{children:ReactNode}) {
 const [state,setState]=useState<State>({profile:null,status:'idle'});
 const current=useRef<Profile|null>(null),generation=useRef(0),pending=useRef<Promise<void>|null>(null);
 const update=useCallback((profile:Profile)=>{generation.current++;pending.current=null;current.current=profile;theme(profile.theme);setState({profile,status:'ready'});},[]);
 const clear=useCallback(()=>{generation.current++;pending.current=null;current.current=null;theme();setState({profile:null,status:'idle'});},[]);
 const reload=useCallback(()=>{
  if(pending.current)return pending.current;
  const id=++generation.current;
  setState(s=>({...s,status:'loading',error:undefined}));
  const request=account.profile().then(profile=>{if(id===generation.current){current.current=profile;theme(profile.theme);setState({profile,status:'ready'});}},error=>{if(id===generation.current){if((error as {status?:number})?.status===401){current.current=null;theme();}setState({profile:current.current,status:'error',error});}}).finally(()=>{if(id===generation.current)pending.current=null;});
  pending.current=request;return request;
 },[]);
 const load=useCallback(()=>current.current?Promise.resolve():reload(),[reload]);
 useEffect(()=>()=>{generation.current++;pending.current=null;theme();},[]);
 return <Context.Provider value={{...state,load,reload,update,clear}}>{children}</Context.Provider>;
}
export const useProfile=()=>useContext(Context);
export const useUnits=()=>useProfile().profile?.units ?? null;
