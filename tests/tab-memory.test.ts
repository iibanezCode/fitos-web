import { expect, test } from "vitest";
import { remember, reset, target } from "../app/shell/tab-memory";

test("each_tab_returns_to_its_own_stack_and_scroll", () => {
  reset();
  remember("entreno", "/app/entreno?segmento=sesiones", 430);
  remember("progreso", "/app/progreso/detalle", 120);
  expect(target("entreno")).toEqual({ href: "/app/entreno?segmento=sesiones", scrollY: 430 });
  expect(target("progreso")).toEqual({ href: "/app/progreso/detalle", scrollY: 120 });
  expect(target("hoy")).toEqual({ href: "/app/hoy", scrollY: 0 });
  reset();
});
