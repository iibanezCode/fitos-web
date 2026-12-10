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
import {bodyApi} from '../app/progress/body-api';
import type {BodySummary} from '../app/progress/body-types';
vi.mock('../app/account/ProfileProvider',()=>({useProfile:()=>({status:'ready',profile:{display_name:'Ana',timezone:'Europe/Madrid',units:'kg'}}),useUnits:()=> 'kg'}));
const body=(over:Partial<BodySummary>={}):BodySummary=>({from:'2026-09-12',to:'2026-12-10',count:0,latest:null,change_kg:null,trend:null,trend_window_days:null,waist_chart:false,delta_14d_kg:null,...over});
beforeEach(()=>{vi.spyOn(progress,'training').mockRejectedValue(new Error('offline'));vi.spyOn(bodyApi,'summary').mockResolvedValue(body());});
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

const hoyWith=async(summary:BodySummary)=>{
 vi.spyOn(progress,'week').mockResolvedValue({week_start:'2026-12-07',week_end:'2026-12-13',sessions:2,volume_kg:80});vi.spyOn(progress,'today').mockResolvedValue([]);vi.spyOn(history,'list').mockResolvedValue({items:[],next_cursor:null});
 vi.spyOn(bodyApi,'summary').mockResolvedValue(summary);mount(createElement(Hoy));
 const tile=(await screen.findByRole('heading',{name:'Progreso'})).closest('a')!;await waitFor(()=>expect(tile.textContent).not.toContain('Cargando'));return tile;
};
test('hoy_shows_the_latest_weight_and_its_change',async()=>{
 const tile=await hoyWith(body({count:6,latest:{date:'2026-12-10',weight_kg:78.4,waist_cm:84},delta_14d_kg:-0.6}));
 expect(tile.getAttribute('href')).toBe('/app/progreso');expect(tile.textContent).toContain('78,4 kg');expect(tile.textContent).toContain('Cambio en 14 días: −0,6 kg');expect(tile.textContent).toContain('Cintura 84,0 cm');expect(tile.textContent).not.toContain('Sin tendencia todavía');expect(tile.querySelector('svg')).toBeNull();
 cleanup();
 const single=await hoyWith(body({count:1,latest:{date:'2026-12-10',weight_kg:78.4,waist_cm:null},delta_14d_kg:null}));
 expect(single.textContent).toContain('78,4 kg');expect(single.textContent).toContain('Sin tendencia todavía');expect(single.textContent).not.toContain('Cintura');expect(single.textContent).not.toContain('Cambio en 14 días');
});
test('hoy_without_measurements_says_so',async()=>{
 const tile=await hoyWith(body());
 expect(tile.textContent).toContain('Sin mediciones');expect(tile.textContent).not.toMatch(/kg|Cintura|tendencia/);
 cleanup();
 vi.spyOn(bodyApi,'summary').mockRejectedValue(new Error('offline'));mount(createElement(Hoy));
 expect(await screen.findByText('No disponible')).toBeTruthy();expect(screen.getByText('2 sesiones esta semana')).toBeTruthy();
});
