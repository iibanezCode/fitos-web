'use client';
import Link from 'next/link';
import type {ReactNode} from 'react';
import {usePathname} from 'next/navigation';
import {accountMessage,AccountError} from './api';
import {useProfile} from './ProfileProvider';
export function AccountFeedback({error}:{error:unknown}){
 const path=usePathname();
 return error!=null?<div role="alert"><p>{accountMessage(error)}</p>{error instanceof AccountError&&error.status===401&&<a href={'/login?next='+encodeURIComponent(path)}>Iniciar sesión</a>}</div>:null;
}
export function ProfileGate({children}:{children:ReactNode}){
 const {profile,status,error,reload}=useProfile();
 if(status==='error')return <><AccountFeedback error={error}/><button onClick={()=>void reload()}>Volver a cargar ajustes</button></>;
 if(!profile)return <p role="status">Cargando tu cuenta…</p>;
 return <>{children}</>;
}
export function SettingsFrame({title,saved,children}:{title:string;saved?:string;children:ReactNode}){
 return <section className="account-section"><Link className="account-back" href="/app/ajustes">← Volver a Ajustes</Link><h1>{title}</h1>{children}<p role="status" aria-live="polite">{saved || ''}</p></section>;
}
