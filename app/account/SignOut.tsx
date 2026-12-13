'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {auth,message} from '../auth/api';
import {useProfile} from './ProfileProvider';
import {Button,Callout} from '../ui';
// Cerrar sesión lives only at the end of Ajustes (NAV-R08, D20): a secondary button without
// confirmation; a failure shows its reason and leaves the button usable.
export function SignOut(){
 const {clear}=useProfile();const router=useRouter();
 const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 async function signOut(){if(busy)return;setBusy(true);setError('');try{await auth.logout();clear();router.replace('/login');router.refresh();}catch(problem){setError(message(problem));setBusy(false);}}
 return <div className="account-sign-out">{error&&<Callout tone="error" alert title={error}/>}<Button variant="secondary" busy={busy} onClick={()=>void signOut()}>Cerrar sesión</Button></div>;
}
