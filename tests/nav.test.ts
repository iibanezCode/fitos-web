import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { SegmentedControl } from "../app/shell/SegmentedControl";
import {afterEach,beforeEach,vi} from 'vitest';
import {cleanup,render as mount,screen} from '@testing-library/react';
import {Hoy} from '../app/hoy/Hoy';
import {fireEvent,waitFor} from '@testing-library/react';
import {progress} from '../app/progress/api';
import {history} from '../app/history/api';
vi.mock('../app/account/ProfileProvider',()=>({useProfile:()=>({status:'ready',profile:{display_name:'Ana',timezone:'Europe/Madrid',units:'kg'}}),useUnits:()=> 'kg'}));
beforeEach(()=>{vi.spyOn(progress,'training').mockRejectedValue(new Error('offline'));});
afterEach(()=>{vi.restoreAllMocks();cleanup();});
import { resolveSegment } from "../app/app/entreno/segment";

test("the_segment_is_addressable_by_url", () => {
  const url = new URL("https://fitos.example/app/entreno?segmento=sesiones");
  const render = () => renderToStaticMarkup(createElement(SegmentedControl, { segment: resolveSegment(url.searchParams.get("segmento") ?? undefined) }));
  expect(resolveSegment(url.searchParams.get("segmento") ?? undefined)).toBe("sesiones");
  for (const html of [render(), render()]) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    expect(doc.querySelector('a[href="/app/entreno?segmento=sesiones"]')?.getAttribute("aria-current")).toBe("page");
  }
  expect(resolveSegment("desconocido")).toBe("rutinas");
});
test('hoy_lists_today_s_completed_sessions',async()=>{
 vi.spyOn(progress,'week').mockResolvedValue({week_start:'2026-12-07',week_end:'2026-12-13',sessions:2,volume_kg:80});
 vi.spyOn(progress,'today').mockResolvedValue([{id:'s1',started_at:'2026-12-08T10:00:00Z',routine_name:'Fuerza',duration_s:3600}]);const list=vi.spyOn(history,'list');
 mount(createElement(Hoy));expect(await screen.findByText('Fuerza')).toBeTruthy();expect(screen.getByText('2 sesiones esta semana')).toBeTruthy();expect(screen.getByText('80 kg')).toBeTruthy();expect(screen.getByRole('link',{name:'Ver sesión'}).getAttribute('href')).toBe('/app/entreno/sesiones/s1');expect(list).not.toHaveBeenCalled();
});

const training=(streak:{current_weeks:number;best_weeks:number})=>({week_start:'2026-12-07',week_end:'2026-12-13',sessions:2,volume_kg:80,active_days:2,target:{sessions_per_week:3,next:null},streak});
test('hoy_shows_the_streak_badge_and_its_detail',async()=>{
 vi.spyOn(progress,'week').mockResolvedValue({week_start:'2026-12-07',week_end:'2026-12-13',sessions:2,volume_kg:80});vi.spyOn(progress,'today').mockResolvedValue([]);vi.spyOn(history,'list').mockResolvedValue({items:[],next_cursor:null});
 vi.spyOn(progress,'training').mockResolvedValue(training({current_weeks:4,best_weeks:6}));
 mount(createElement(Hoy));const badge=await screen.findByRole('button',{name:'4 semanas'});
 expect(screen.getByText('2 sesiones esta semana')).toBeTruthy();expect(screen.getByText('Objetivo: 3 sesiones por semana')).toBeTruthy();
 expect(badge.textContent).toBe('4 semanas');expect(document.body.textContent).not.toMatch(/🔥|cuenta atrás|pierdas/i);expect(badge.closest('a')).toBeNull();
 fireEvent.click(badge);const sheet=await screen.findByRole('dialog',{name:'Racha semanal'});
 expect(sheet.textContent).toContain('Racha actual4 semanas');expect(sheet.textContent).toContain('Mejor racha6 semanas');expect(sheet.textContent).toContain('2 de 3');expect(sheet.textContent).toContain('no hay semana de gracia');
 fireEvent.click(screen.getByRole('button',{name:'Cerrar'}));await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
});
test('hoy_shows_no_badge_without_a_streak',async()=>{
 vi.spyOn(progress,'week').mockResolvedValue({week_start:'2026-12-07',week_end:'2026-12-13',sessions:2,volume_kg:80});vi.spyOn(progress,'today').mockResolvedValue([]);vi.spyOn(history,'list').mockResolvedValue({items:[],next_cursor:null});
 vi.spyOn(progress,'training').mockResolvedValue(training({current_weeks:0,best_weeks:3}));
 mount(createElement(Hoy));expect(await screen.findByText('Objetivo: 3 sesiones por semana')).toBeTruthy();
 expect(screen.getByText('2 sesiones esta semana')).toBeTruthy();expect(screen.getByText('80 kg')).toBeTruthy();expect(screen.queryByRole('button',{name:/semana/})).toBeNull();
});
