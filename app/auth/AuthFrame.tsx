import type { ReactNode } from 'react';
import { Mark } from '../shell/Logo';
import { Callout, Card, PageHeader } from '../ui';
import './auth.css';

// The auth screens: the mark, the title and a carved card. Errors and notices go in `feedback`,
// right after the card (a Callout is never inside a Card). A screen with no children shows no card.
export function AuthFrame({title, description, children, feedback}:{title:string;description:string;children?:ReactNode;feedback?:ReactNode}) {
 return <div className="auth-page"><header className="auth-brand"><Mark /></header><main className="auth-main"><span className="auth-eyebrow">Tu espacio personal</span><PageHeader title={title} /><p className="auth-intro">{description}</p>{children!=null&&<div className="auth-card"><Card>{children}</Card></div>}{feedback}</main></div>;
}

// The alert region of a form: always present (assistive technology announces what it receives),
// its id is what the fields describe themselves with, and the Callout inside carries no role.
export function AuthFeedback({id, error}:{id?:string;error:string}) {
 return <div className="auth-feedback" id={id} role="alert">{error&&<Callout tone="error" title={error}/>}</div>;
}
