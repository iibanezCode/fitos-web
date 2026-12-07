import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { SegmentedControl } from "../app/shell/SegmentedControl";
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
