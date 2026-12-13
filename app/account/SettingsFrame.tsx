'use client';
import type {ReactNode} from 'react';
import {usePathname} from 'next/navigation';
import {Button,ButtonLink,Callout, PageHeader, Skeleton} from '../ui';
import {accountMessage,AccountError} from './api';
import {useProfile} from './ProfileProvider';
// An account error as a Callout (never inside a Card: screens place it above their cards), with
// a secondary retry when the caller offers one and the way back to login after a 401.
export function AccountFeedback({error,retryLabel,onRetry}:{error:unknown;retryLabel?:string;onRetry?:()=>void}){
 const path=usePathname();
 if(error==null)return null;
 const expired=error instanceof AccountError&&error.status===401;
 const actions=expired||(retryLabel&&onRetry)?<>{expired&&<ButtonLink href={'/login?next='+encodeURIComponent(path)}>Iniciar sesión</ButtonLink>}{retryLabel&&onRetry&&<Button onClick={onRetry}>{retryLabel}</Button>}</>:undefined;
 return <Callout tone="error" alert title={accountMessage(error)} actions={actions}/>;
}
export function ProfileGate({children}:{children:ReactNode}){
 const {profile,status,error,reload}=useProfile();
 if(status==='error')return <AccountFeedback error={error} retryLabel="Volver a cargar ajustes" onRetry={()=>void reload()}/>;
 if(!profile)return <Skeleton variant="card" label="Cargando tu cuenta…"/>;
 return <>{children}</>;
}
export function SettingsFrame({title,saved,children}:{title:string;saved?:string;children:ReactNode}){
 return <section className="account-section"><PageHeader title={title} />{children}<div role="status" aria-live="polite">{saved?<Callout tone="info" title={saved}/>:null}</div></section>;
}
