import type { ReactNode } from 'react';
import { Mark } from '../shell/Logo';
import './auth.css';
export function AuthFrame({title, description, children}:{title:string;description:string;children:ReactNode}) {
 return <div className="auth-page"><header className="auth-brand"><Mark /></header><main className="auth-main"><span className="auth-eyebrow">Tu espacio personal</span><h1>{title}</h1><p className="auth-intro">{description}</p><div className="auth-card">{children}</div></main></div>;
}
