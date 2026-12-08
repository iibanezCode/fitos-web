import React from 'react';
import {afterEach,expect,test,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {sessions,SessionConflictError,SessionError} from '../app/sessions/api';
import {StartRoutine} from '../app/sessions/StartRoutine';
import {DraftBanner} from '../app/sessions/DraftBanner';
const {push}=vi.hoisted(()=>({push:vi.fn()}));
vi.mock('next/navigation',()=>({useRouter:()=>({push})}));
const draft={version:2,started_at:'2026-12-01T10:00:00Z',routine_name:'Fuerza',exercises:[{exercise_id:'a',name:'Press',sets:[{weight_kg:40,reps:8,completed:true}]}]};
afterEach(()=>{vi.restoreAllMocks();push.mockReset();});
const start=()=>render(React.createElement(StartRoutine,{id:'r',name:'Fuerza'}));
const click=()=>fireEvent.click(screen.getByRole('button',{name:'Empezar rutina Fuerza'}));

test('empezar_starts_a_draft_or_asks_and_the_entry_continues_it',async()=>{
 const get=vi.spyOn(sessions,'draft').mockResolvedValue(null), post=vi.spyOn(sessions,'start').mockResolvedValue(draft), discard=vi.spyOn(sessions,'discard').mockResolvedValue(); start(); click(); await waitFor(()=>expect(push).toHaveBeenCalledWith('/app/entreno/sesiones/nueva')); expect(post).toHaveBeenCalledWith('r'); cleanup(); push.mockClear(); post.mockClear();
 get.mockResolvedValue(draft); start(); const trigger=screen.getByRole('button'); trigger.focus(); click(); await screen.findByRole('dialog',{name:'Ya tienes una sesión en curso'}); expect(screen.getByText('1 series completadas')).toBeTruthy(); fireEvent.click(screen.getByText('Cancelar')); expect(post).not.toHaveBeenCalled(); expect(document.activeElement).toBe(trigger);
 click(); fireEvent.click(await screen.findByText('Continuar')); expect(post).not.toHaveBeenCalled(); expect(push).toHaveBeenCalled(); cleanup();
 start(); click(); fireEvent.click(await screen.findByText('Descartar y empezar')); expect(discard).not.toHaveBeenCalled(); expect(screen.getByText('Se perderán las series de la sesión en curso')).toBeTruthy(); fireEvent.click(screen.getByText('Confirmar descarte y empezar')); await waitFor(()=>expect(post).toHaveBeenCalledTimes(1)); expect(discard.mock.invocationCallOrder[0]).toBeLessThan(post.mock.invocationCallOrder[0]); cleanup();
 render(<DraftBanner/>); expect(await screen.findByRole('link',{name:'Continuar sesión'})).toHaveProperty('pathname','/app/entreno/sesiones/nueva'); cleanup(); get.mockResolvedValue(null); render(<DraftBanner/>); await act(async()=>{}); expect(screen.queryByRole('link')).toBeNull(); cleanup(); get.mockRejectedValue(new Error()); render(<DraftBanner/>); await act(async()=>{}); expect(screen.queryByRole('link')).toBeNull();
});
test('racing starts failed delete failed post and double clicks keep the sheet safe',async()=>{
 let accept!: (d:null)=>void; const get=vi.spyOn(sessions,'draft').mockImplementationOnce(()=>new Promise(r=>{accept=r;})); const post=vi.spyOn(sessions,'start').mockRejectedValueOnce(new SessionConflictError('draft_exists',draft)); start(); click(); click(); expect(get).toHaveBeenCalledTimes(1); await act(async()=>accept(null)); await screen.findByRole('dialog');
 const discard=vi.spyOn(sessions,'discard').mockRejectedValueOnce(new Error()).mockResolvedValue(); fireEvent.click(screen.getByText('Descartar y empezar')); fireEvent.click(screen.getByText('Confirmar descarte y empezar')); await screen.findByRole('alert'); expect(screen.getByRole('dialog')).toBeTruthy(); expect(post).toHaveBeenCalledTimes(1);
 post.mockRejectedValueOnce(new SessionError('not_found',404)); fireEvent.click(screen.getByText('Confirmar descarte y empezar')); await screen.findByText('Rutina no encontrada'); expect(discard).toHaveBeenCalledTimes(2); expect(screen.getByRole('dialog')).toBeTruthy(); fireEvent.keyDown(screen.getByRole('dialog'),{key:'Escape'}); expect(screen.queryByRole('dialog')).toBeNull();
});

test('the_sheet_traps_focus_and_cancels_without_mutating_the_draft',async()=>{
 vi.spyOn(sessions,'draft').mockResolvedValue(draft); const post=vi.spyOn(sessions,'start'), discard=vi.spyOn(sessions,'discard'); start(); const trigger=screen.getByRole('button'); trigger.focus(); click(); const modal=await screen.findByRole('dialog'); const first=screen.getByText('Continuar'), last=screen.getByText('Cancelar'); await waitFor(()=>expect(document.activeElement).toBe(first)); first.focus(); fireEvent.keyDown(modal,{key:'Tab',shiftKey:true}); expect(document.activeElement).toBe(last); fireEvent.keyDown(modal,{key:'Tab'}); expect(document.activeElement).toBe(first); fireEvent.keyDown(modal,{key:'Escape'}); expect(document.activeElement).toBe(trigger); expect(post).not.toHaveBeenCalled(); expect(discard).not.toHaveBeenCalled();
});

test('the_sheet_returns_focus_to_the_trigger_that_was_disabled_while_starting',async()=>{
 let resolve!: (d: typeof draft)=>void;
 vi.spyOn(sessions,'draft').mockImplementation(()=>new Promise(r=>{resolve=r;}));
 start(); const trigger=screen.getByRole('button',{name:'Empezar rutina Fuerza'}); trigger.focus(); click();
 expect((trigger as HTMLButtonElement).disabled).toBe(true);
 // Browsers can move focus to body when a focused control becomes disabled.
 trigger.blur(); expect(document.activeElement).toBe(document.body);
 await act(async()=>resolve(draft));
 const modal=await screen.findByRole('dialog'); fireEvent.keyDown(modal,{key:'Escape'});
 expect(document.activeElement).toBe(trigger);
});
