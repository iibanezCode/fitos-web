import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { Shell } from "../app/shell/Shell";
import { FocusedFlow } from "../app/shell/FocusedFlow";

vi.mock("next/navigation", () => ({ usePathname: () => "/app/entreno/sesiones/1", useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams() }));
test("the_logger_hides_the_bottom_bar_and_the_detail_keeps_it", () => {
  const view = render(<Shell><FocusedFlow /><p>Registro</p></Shell>);
  expect(screen.queryByRole("navigation", { name: "Navegación inferior" })).toBeNull();
  view.rerender(<Shell><p>Detalle</p></Shell>);
  expect(screen.getByRole("navigation", { name: "Navegación inferior" })).toBeTruthy();
  view.rerender(<Shell><FocusedFlow /><p>Registro</p></Shell>);
  expect(screen.queryByRole("navigation", { name: "Navegación inferior" })).toBeNull();
  view.unmount();
  render(<Shell><p>Detalle</p></Shell>);
  expect(screen.getByRole("navigation", { name: "Navegación inferior" })).toBeTruthy();
});
