import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { SegmentedControl } from "../app/shell/SegmentedControl";
import {afterEach,beforeEach,vi} from 'vitest';
import {cleanup,render as mount,screen} from '@testing-library/react';
import {Hoy} from '../app/hoy/Hoy';
import {fireEvent,waitFor,within} from '@testing-library/react';
import {readFileSync} from 'node:fs';
import {readCss,readSource} from './style-helper';
import {Shell} from '../app/shell/Shell';
import {Comunidad} from '../app/community/Comunidad';
import {destinations,tabForPath,titleForPath} from '../app/shell/destinations';
import {progress} from '../app/progress/api';
import {history} from '../app/history/api';
import {bodyApi} from '../app/progress/body-api';
import {nutrition} from '../app/nutrition/api';
import type {BodySummary} from '../app/progress/body-types';
const nav=vi.hoisted(()=>({path:'/app/hoy'}));
vi.mock('next/navigation',()=>({usePathname:()=>nav.path,useRouter:()=>({push:vi.fn(),replace:vi.fn(),refresh:vi.fn()}),useSearchParams:()=>new URLSearchParams()}));
vi.mock('../app/account/ProfileProvider',()=>({useProfile:()=>({status:'ready',profile:{display_name:'Ana',timezone:'Europe/Madrid',units:'kg'},clear:vi.fn()}),useUnits:()=> 'kg'}));
const body=(over:Partial<BodySummary>={}):BodySummary=>({from:'2026-09-12',to:'2026-12-10',count:0,latest:null,change_kg:null,trend:null,trend_window_days:null,waist_chart:false,delta_14d_kg:null,...over});
// Hoy also asks for today's nutrition (NAV-041); an empty day keeps these tests about the other cards.
beforeEach(()=>{vi.spyOn(nutrition,'day').mockResolvedValue({date:'2026-12-13',readonly:false,meals:[],totals:null,target:null,remaining:null});vi.spyOn(progress,'training').mockRejectedValue(new Error('offline'));vi.spyOn(bodyApi,'summary').mockResolvedValue(body());});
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
 // Measurements today and in the last 14 days give a 14-day change and a trend (NAV-014).
 const trend=[{date:'2026-11-28',weight_kg:79.2},{date:'2026-12-02',weight_kg:79.0},{date:'2026-12-06',weight_kg:78.7},{date:'2026-12-10',weight_kg:78.5}];
 const tile=await hoyWith(body({count:6,latest:{date:'2026-12-10',weight_kg:78.4,waist_cm:84},trend,trend_window_days:7,delta_14d_kg:-0.6}));
 expect(tile.getAttribute('href')).toBe('/app/progreso');expect(tile.textContent).toContain('78,4 kg');expect(tile.textContent).toContain('Cambio en 14 días: −0,6 kg');expect(tile.textContent).toContain('Cintura 84,0 cm');expect(tile.textContent).not.toContain('Sin tendencia todavía');
 // The trend as a sparkline: decorative, one segment per pair of trend values.
 const spark=tile.querySelector('svg.ui-sparkline')!;expect(spark).not.toBeNull();expect(spark.getAttribute('aria-hidden')).toBe('true');
 expect(spark.querySelector('.ui-sparkline-line')!.getAttribute('d')!.split(' C')).toHaveLength(trend.length);
 cleanup();
 const single=await hoyWith(body({count:1,latest:{date:'2026-12-10',weight_kg:78.4,waist_cm:null},delta_14d_kg:null}));
 expect(single.textContent).toContain('78,4 kg');expect(single.textContent).toContain('Sin tendencia todavía');expect(single.textContent).not.toContain('Cintura');expect(single.textContent).not.toContain('Cambio en 14 días');expect(single.querySelector('svg.ui-sparkline')).toBeNull();
});
test('hoy_without_measurements_says_so',async()=>{
 const tile=await hoyWith(body());
 expect(tile.textContent).toContain('Sin mediciones');expect(tile.textContent).not.toMatch(/kg|Cintura|tendencia/);
 cleanup();
 vi.spyOn(bodyApi,'summary').mockRejectedValue(new Error('offline'));mount(createElement(Hoy));
 expect(await screen.findByText('No disponible')).toBeTruthy();expect(screen.getByText('2 sesiones esta semana')).toBeTruthy();
});

const communityFetch=()=>vi.stubGlobal('fetch',vi.fn((url:string)=>Promise.resolve(new Response(JSON.stringify(url.endsWith('/unread-count')?{unread_count:2}:url.includes('friend')?{items:[{handle:'bea'}],incoming:[{id:'r1'}]}:{error:{code:'not_found'}}),{status:url.endsWith('/unread-count')?200:404}))));
test('the_top_bar_opens_comunidad_and_the_bell',async()=>{
 communityFetch();nav.path='/app/comunidad';
 mount(createElement(Shell,null,createElement(Comunidad)));
 const header=document.querySelector('header.top-bar') as HTMLElement;
 const links=within(header).getAllByRole('link');
 const names=links.map(l=>l.getAttribute('aria-label'));
 expect(names.indexOf('Comunidad')).toBe(names.indexOf('Asistente')+1);
 expect(within(header).getAllByRole('link',{name:'Comunidad'})).toHaveLength(1);
 expect(within(header).getByRole('link',{name:'Comunidad'}).getAttribute('href')).toBe('/app/comunidad');
 const bell=await within(header).findByRole('link',{name:'Notificaciones, 2 sin leer'});
 expect(bell.getAttribute('href')).toBe('/app/notificaciones');expect(bell.textContent).toBe('2');
 // The title is the screen's own h1 «Comunidad»; the top bar repeats no section title (NAV-R01, NAV-048).
 expect(screen.getAllByRole('heading',{level:1}).map(h=>h.textContent)).toEqual(['Comunidad']);
 const outsideControls=[...header.childNodes].filter(n=>!(n instanceof Element&&(n.classList.contains('back-link')||n.classList.contains('top-bar-actions'))));
 expect(outsideControls.map(n=>n.textContent).join('')).toBe('');expect(header.querySelector('h1,h2,h3')).toBeNull();
 expect(titleForPath('/app/comunidad')).toBe('Comunidad');
 for(const name of ['Navegación lateral','Navegación compacta','Navegación inferior']){
  const tabs=within(screen.getByRole('navigation',{name}));
  expect(tabs.queryByRole('link',{name:/Comunidad/})).toBeNull();
  expect(tabs.getAllByRole('link').map(l=>l.textContent?.trim())).toEqual(['Hoy','Entreno','Progreso','Nutrición']);
 }
 expect(document.querySelectorAll('a[href="/app/comunidad"]')).toHaveLength(1);
 expect(destinations).toHaveLength(4);expect(tabForPath('/app/comunidad')).toBeUndefined();
 nav.path='/app/hoy';
});
test('hoy_carries_no_social_card',async()=>{
 communityFetch();
 vi.spyOn(progress,'week').mockResolvedValue({week_start:'2026-12-07',week_end:'2026-12-13',sessions:2,volume_kg:80});vi.spyOn(progress,'today').mockResolvedValue([]);vi.spyOn(history,'list').mockResolvedValue({items:[],next_cursor:null});
 mount(createElement(Hoy));expect(await screen.findByText('2 sesiones esta semana')).toBeTruthy();
 expect(document.querySelector('a[href="/app/comunidad"]')).toBeNull();
 expect(document.body.textContent).not.toMatch(/amig|solicitud|Comunidad|perfil público/i);
 expect((fetch as unknown as {mock:{calls:string[][]}}).mock.calls.filter(c=>String(c[0]).includes('/api/notifications')||String(c[0]).includes('/api/community'))).toHaveLength(0);
 expect(screen.getByRole('heading',{name:'Progreso'})).toBeTruthy();
 const hoy=readSource('app/hoy/Hoy.tsx');expect(hoy.mentions('comunidad')).toBe(false);expect(hoy.mentions('community')).toBe(false);
});
test('the_top_bar_fits_at_every_width',()=>{
 const css=readCss('app/shell/shell.css');
 expect(css.rules('.top-bar-actions a')).toContainEqual(expect.objectContaining({width:'44px',height:'44px'}));
 expect(css.rules('.back-link')).toContainEqual(expect.objectContaining({'min-height':'44px','min-width':'44px'}));
 expect(css.rules('.top-bar-actions .assistant-entry')).toContainEqual(expect.objectContaining({'min-width':'44px',height:'44px'}));
 expect(css.rules('.entry-label',{media:'(max-width: 479px)'})).toContainEqual(expect.objectContaining({'clip-path':expect.any(String)}));
 expect(css.rules('.entry-label',{match:'mentions'})).not.toContainEqual(expect.objectContaining({display:'none'}));
 expect(css.declarations.filter(d=>d.prop==='overflow-x'&&d.value.startsWith('scroll'))).toEqual([]);
 mount(createElement(Shell,null,'x'));
 const header=document.querySelector('header.top-bar') as HTMLElement;
 for(const name of ['Asistente','Comunidad','Notificaciones','Perfil y ajustes']){const link=within(header).getByRole('link',{name});expect(link.getAttribute('aria-label')).toBe(name);expect(Number(link.querySelector('svg')!.getAttribute('width'))).toBeGreaterThanOrEqual(24);}
});

test("the_manifest_of_the_07_concepts_is_consistent", () => {
  type Entry = { id: string; deviations: string[] };
  const read = (folder: string): Entry[] => JSON.parse(readFileSync(`docs/design/concepts/${folder}/manifest.json`, "utf8"));
  const registration = /^DESIGN\.md generatedConcepts registra este concepto \(propose [\w-]+, aceptado por Igor el \d{4}-\d{2}-\d{2}\)\.$/;
  for (const folder of ["04-03", "05", "08ab", "14"]) {
    for (const item of read(folder)) expect(item.deviations[0]).toMatch(registration);
  }
  const manifest = read("07");
  expect(manifest).toHaveLength(6);
  for (const item of manifest) {
    expect(item.deviations.filter((entry) => registration.test(entry))).toHaveLength(1);
    expect(item.deviations[0]).toMatch(/\(propose 07, /);
    for (const entry of item.deviations) {
      expect(entry.match(/DESIGN\.md/g)).toHaveLength(1);
      expect(entry.endsWith(".")).toBe(true);
      expect(entry).not.toMatch(/[.!?]\s+[A-ZÁÉÍÓÚÑ]/);
      expect(entry).not.toMatch(/no registra|PENDIENTE/);
      if (entry !== item.deviations[0]) expect(entry.startsWith("DESIGN.md: ")).toBe(true);
    }
  }
});
