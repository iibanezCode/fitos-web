import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { SegmentedControl } from "../app/shell/SegmentedControl";
import {afterEach,vi} from 'vitest';
import {cleanup,render as mount,screen} from '@testing-library/react';
import {Hoy} from '../app/hoy/Hoy';
import {progress} from '../app/progress/api';
import {history} from '../app/history/api';
vi.mock('../app/account/ProfileProvider',()=>({useProfile:()=>({status:'ready',profile:{display_name:'Ana',timezone:'Europe/Madrid',units:'kg'}}),useUnits:()=> 'kg'}));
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
