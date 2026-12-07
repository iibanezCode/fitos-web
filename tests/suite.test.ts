import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

test("the_suite_runs_in_a_dom_environment", () => {
  render(createElement("p", null, "Entorno DOM"));
  expect(screen.getByText("Entorno DOM")).toBeTruthy();
});
