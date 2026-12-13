// Auth, onboarding and Cuenta on DESIGN.md v3.0 (DSN-R10, DSN-031): the task contribution of nature-overhaul T13.
// The reviewer's pass at 390 and 1280 px in light and dark is manual and belongs to delivery.
import { useEffect, type ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { LoginForm } from "../app/auth/LoginForm";
import { RegisterForm } from "../app/auth/RegisterForm";
import { ForgotPassword } from "../app/auth/ForgotPassword";
import { ResetPassword } from "../app/auth/ResetPassword";
import { VerifyEmail } from "../app/auth/VerifyEmail";
import { SessionGuard } from "../app/auth/SessionGuard";
import { Onboarding } from "../app/account/Onboarding";
import { ProfileForm } from "../app/account/ProfileForm";
import { Preferences } from "../app/account/Preferences";
import { Security } from "../app/account/Security";
import { DataPrivacy } from "../app/account/DataPrivacy";
import { ProfileProvider, useProfile } from "../app/account/ProfileProvider";
import AjustesPage from "../app/app/ajustes/page";
import { auth, AuthError } from "../app/auth/api";
import { account, AccountError, type Profile } from "../app/account/api";
import { injectStyles, readCss } from "./style-helper";

const nav = vi.hoisted(() => ({ router: { replace: () => {}, refresh: () => {}, push: () => {} } }));
vi.mock("next/navigation", () => ({ useRouter: () => nav.router, usePathname: () => "/app/ajustes/perfil", useSearchParams: () => new URLSearchParams() }));
afterEach(() => { vi.restoreAllMocks(); cleanup(); window.history.replaceState({}, "", "/"); });

const profile: Profile = { display_name: "Ana", timezone: "Europe/Madrid", units: "kg", locale: "es-ES", theme: "light" };
const member = { id: "1", email: "ana@example.com", display_name: null, onboarded: false };
const SHARED_BUTTONS = ["ui-button", "ui-list-row-button"];
const variantOf = (button: HTMLElement) => [...button.classList].find((name) => /^ui-button--(primary|secondary|tertiary|danger)$/.test(name));
const TEXT_COLORS = new Set(["var(--text-primary)", "var(--text-secondary)", "var(--text-tertiary)", "var(--action-text)", "inherit"]);

// What every screen of the task keeps: shared controls only, one primary per card, nothing carved
// inside a carved card (a Callout sits beside its card), and one alert announced per error.
function recipes() {
  for (const button of screen.queryAllByRole("button")) expect(SHARED_BUTTONS.some((name) => button.classList.contains(name)), button.textContent ?? "").toBe(true);
  for (const field of document.querySelectorAll("input, select, textarea")) expect(field.classList.contains("ui-control") || field.classList.contains("ui-radio-input"), field.outerHTML).toBe(true);
  for (const card of document.querySelectorAll(".ui-card")) expect(card.querySelectorAll(".ui-button--primary").length, card.textContent ?? "").toBeLessThanOrEqual(1);
  expect(document.querySelectorAll(".ui-card--carved .ui-callout, .ui-card--carved .ui-card--carved")).toHaveLength(0);
  expect(document.querySelectorAll("[role=alert] [role=alert], .ui-callout[role=alert] .ui-callout[role=alert]")).toHaveLength(0);
  for (const link of screen.queryAllByRole("link")) expect(link.classList.contains("ui-button") || link.classList.contains("ui-list-row-link") || link.closest(".account-attribution-links") !== null, link.textContent ?? "").toBe(true);
}
const primary = (name: string | RegExp) => expect(variantOf(screen.getByRole("button", { name }))).toBe("ui-button--primary");
const wide = (name: string | RegExp) => expect(screen.getByRole("button", { name }).classList.contains("ui-button--wide")).toBe(true);
function Seed({ children }: { children: ReactNode }) { const { update } = useProfile(); useEffect(() => update(profile), [update]); return <>{children}</>; }
const inSettings = (screenNode: ReactNode) => render(<ProfileProvider><Seed>{screenNode}</Seed></ProfileProvider>);

test("auth_onboarding_and_cuenta_follow_the_v3_recipes", async () => {
  // Login: the mark, a carved card, one wide primary, tertiary links, one alert region after the card.
  vi.spyOn(auth, "login").mockRejectedValue(new AuthError("invalid_credentials", 401));
  render(<LoginForm />);
  expect(document.querySelector("header.auth-brand")!.querySelector("svg")).not.toBeNull();
  expect(document.querySelector(".auth-card > .ui-card--carved")).not.toBeNull();
  fireEvent.change(screen.getByLabelText("Correo electrónico"), { target: { value: "ana@example.com" } });
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "wrong" } });
  fireEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));
  const failure = await screen.findByText("El correo o la contraseña no coinciden.");
  const region = document.getElementById("login-error")!;
  expect(region.getAttribute("role")).toBe("alert");
  expect(region.querySelector(".ui-callout--error")!.contains(failure)).toBe(true);
  expect(region.previousElementSibling!.classList.contains("auth-card")).toBe(true);
  expect(screen.getByLabelText("Contraseña").getAttribute("aria-describedby")).toBe("login-error");
  primary("Iniciar sesión"); wide("Iniciar sesión");
  for (const name of ["¿Has olvidado tu contraseña?", "Crear cuenta"]) expect(screen.getByRole("link", { name }).classList.contains("ui-button--tertiary"), name).toBe(true);
  recipes(); cleanup();

  // Registro: the password error and hint belong to the field; check your email keeps one primary.
  vi.spyOn(auth, "register").mockRejectedValueOnce(new AuthError("password_too_short", 422)).mockResolvedValueOnce({ status: "check_email" });
  render(<RegisterForm />);
  fireEvent.change(screen.getByLabelText("Correo electrónico"), { target: { value: "ana@example.com" } });
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "abc" } });
  fireEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));
  await screen.findByText("La contraseña debe tener al menos 12 caracteres.");
  const password = screen.getByLabelText("Contraseña");
  expect(password.classList.contains("ui-control")).toBe(true);
  expect(password.getAttribute("aria-invalid")).toBe("true");
  expect(document.getElementById(password.getAttribute("aria-describedby")!.split(" ").at(-1)!)!.getAttribute("role")).toBe("alert");
  expect(password.getAttribute("aria-describedby")!.split(" ").some((id) => document.getElementById(id)!.textContent === "Usa al menos 12 caracteres.")).toBe(true);
  recipes();
  fireEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));
  await screen.findByText("Revisa tu correo");
  expect(variantOf(screen.getByRole("button", { name: "Reenviar enlace" }))).toBe("ui-button--secondary");
  recipes(); cleanup();

  // Recuperar acceso: an alert exists before any error; the done view offers a tertiary way back.
  render(<ForgotPassword />);
  expect(screen.getByRole("alert").classList.contains("auth-feedback")).toBe(true);
  primary("Enviar instrucciones"); recipes(); cleanup();
  vi.spyOn(auth, "forgot").mockResolvedValue({ status: "check_email" });
  render(<ForgotPassword />);
  fireEvent.change(screen.getByLabelText("Correo electrónico"), { target: { value: "ana@example.com" } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar instrucciones" }));
  expect((await screen.findByRole("link", { name: "Volver a iniciar sesión" })).classList.contains("ui-button--tertiary")).toBe(true);
  recipes(); cleanup();

  // Nueva contraseña: the form, the expired link and the confirmation.
  window.history.replaceState({}, "", "/reset-password?token=abc");
  vi.spyOn(auth, "reset").mockRejectedValueOnce(new AuthError("password_too_short", 422)).mockRejectedValueOnce(new AuthError("token_expired_or_used", 410));
  render(<ResetPassword />);
  fireEvent.change(await screen.findByLabelText("Nueva contraseña"), { target: { value: "short" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar contraseña" }));
  await screen.findByText("La contraseña debe tener al menos 12 caracteres.");
  primary("Guardar contraseña"); recipes();
  fireEvent.click(screen.getByRole("button", { name: "Guardar contraseña" }));
  const expired = await screen.findByRole("link", { name: "Solicitar otro enlace" });
  expect(variantOf(expired)).toBe("ui-button--primary");
  recipes(); cleanup();

  // Confirmar correo: confirmed (primary link) and expired (resend form, status after the card).
  window.history.replaceState({}, "", "/verify-email?token=one");
  vi.spyOn(auth, "verify").mockResolvedValueOnce({ status: "verified" });
  render(<VerifyEmail />);
  expect(variantOf(await screen.findByRole("link", { name: "Ir a iniciar sesión" }))).toBe("ui-button--primary");
  recipes(); cleanup();
  window.history.replaceState({}, "", "/verify-email");
  vi.spyOn(auth, "resend").mockResolvedValue({ status: "check_email" });
  render(<VerifyEmail />);
  fireEvent.change(await screen.findByLabelText("Correo electrónico"), { target: { value: "ana@example.com" } });
  fireEvent.click(screen.getByRole("button", { name: "Reenviar enlace" }));
  const sent = await screen.findByText("Si podemos procesar la solicitud, recibirás un nuevo enlace.");
  expect(sent.closest("[role=status]")!.previousElementSibling).not.toBeNull();
  expect(sent.closest(".ui-card")).toBeNull();
  primary("Reenviar enlace"); recipes(); cleanup();

  // Onboarding: the field error, then the session error and the saved view with no card.
  vi.spyOn(auth, "me").mockResolvedValue(member);
  render(<Onboarding />);
  fireEvent.click(await screen.findByRole("button", { name: "Continuar a Hoy" }));
  const name = screen.getByLabelText("Nombre visible");
  expect(name.classList.contains("ui-control")).toBe(true);
  expect(name.getAttribute("aria-invalid")).toBe("true");
  primary("Continuar a Hoy"); wide("Continuar a Hoy"); recipes(); cleanup();
  vi.spyOn(auth, "me").mockRejectedValue(new Error("offline"));
  render(<Onboarding />);
  const retry = await screen.findByRole("button", { name: "Volver a intentar" });
  expect(variantOf(retry)).toBe("ui-button--secondary");
  expect(document.querySelector(".auth-card")).toBeNull();
  expect(retry.closest(".ui-callout--error")!.closest("[role=alert]")).not.toBeNull();
  recipes(); cleanup();
  vi.spyOn(auth, "me").mockResolvedValue(member);
  vi.spyOn(account, "saveProfile").mockResolvedValue(profile);
  render(<Onboarding />);
  fireEvent.change(await screen.findByLabelText("Nombre visible"), { target: { value: "Ana" } });
  fireEvent.click(screen.getByRole("button", { name: "Continuar a Hoy" }));
  expect(variantOf(await screen.findByRole("link", { name: "Ir a Hoy" }))).toBe("ui-button--primary");
  expect(screen.getByText("Todo listo").closest("[role=status]")).not.toBeNull();
  recipes(); cleanup();

  // La guarda de sesión: a whole-page error with a primary retry, outside any card.
  vi.spyOn(auth, "me").mockRejectedValue(new Error("offline"));
  render(<SessionGuard>Privado</SessionGuard>);
  await screen.findByRole("button", { name: "Volver a intentar" });
  primary("Volver a intentar");
  expect(screen.getByRole("alert").classList.contains("ui-callout--error")).toBe(true);
  recipes(); cleanup();

  // Ajustes: a carved list of shared rows, Cerrar sesión secondary.
  vi.spyOn(auth, "logout").mockResolvedValue();
  render(<AjustesPage />);
  expect(screen.getByRole("navigation", { name: "Secciones de ajustes" }).querySelectorAll(".ui-card--carved > .ui-list-row--link")).toHaveLength(4);
  expect(variantOf(screen.getByRole("button", { name: "Cerrar sesión" }))).toBe("ui-button--secondary");
  recipes(); cleanup();

  // Perfil: carved fields, a read-only Idioma, one primary; the error sits above the card.
  vi.spyOn(account, "saveProfile").mockRejectedValue(new AccountError("network_error"));
  inSettings(<ProfileForm />);
  expect(screen.getByLabelText("Idioma").classList.contains("ui-control")).toBe(true);
  expect((screen.getByLabelText("Idioma") as HTMLInputElement).readOnly).toBe(true);
  for (const label of ["Zona horaria", "Unidades"]) expect(screen.getByLabelText(label).closest(".ui-select-box"), label).not.toBeNull();
  primary("Guardar perfil");
  fireEvent.click(screen.getByRole("button", { name: "Guardar perfil" }));
  const problem = await screen.findByText("Comprueba tu conexión e inténtalo de nuevo.");
  expect(problem.closest(".ui-callout--error")!.compareDocumentPosition(document.querySelector(".ui-card")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  recipes(); cleanup();

  // Preferencias: the shared radio group and a saved notice in the status after the card.
  vi.spyOn(account, "preferences").mockResolvedValue(profile);
  inSettings(<Preferences />);
  expect(screen.getByLabelText("Claro").classList.contains("ui-radio-input")).toBe(true);
  primary("Guardar preferencias");
  fireEvent.click(screen.getByRole("button", { name: "Guardar preferencias" }));
  const saved = await screen.findByText("Preferencias guardadas");
  expect(saved.closest("[role=status]")!.querySelector(".ui-callout--info")).not.toBeNull();
  recipes(); cleanup();

  // Seguridad: field errors on the field, sessions as list rows with a Badge or a secondary button.
  vi.spyOn(account, "sessions").mockResolvedValue([{ id: "1", device: "Actual", created_at: "2026-12-01", current: true }, { id: "2", device: "Otro", created_at: "2026-12-01", current: false }]);
  vi.spyOn(account, "password").mockRejectedValue(new AccountError("wrong_current_password", 403));
  render(<Security />);
  await screen.findByText("Actual");
  expect(screen.getByText("Esta sesión").classList.contains("ui-badge")).toBe(true);
  expect(document.querySelectorAll("ul.ui-card--carved > .ui-list-row")).toHaveLength(2);
  expect(variantOf(screen.getByRole("button", { name: "Cerrar sesión" }))).toBe("ui-button--secondary");
  fireEvent.change(screen.getByLabelText("Contraseña actual"), { target: { value: "x" } });
  fireEvent.change(screen.getByLabelText("Nueva contraseña"), { target: { value: "new-password" } });
  primary("Cambiar contraseña");
  fireEvent.click(screen.getByRole("button", { name: "Cambiar contraseña" }));
  await screen.findByText("La contraseña actual no coincide.");
  expect(screen.getByLabelText("Contraseña actual").getAttribute("aria-invalid")).toBe("true");
  recipes(); cleanup();
  vi.spyOn(account, "sessions").mockRejectedValue(new AccountError("network_error"));
  render(<Security />);
  const reload = await screen.findByRole("button", { name: "Volver a cargar sesiones" });
  expect(variantOf(reload)).toBe("ui-button--secondary");
  recipes(); cleanup();

  // Datos y privacidad: unavailable rows carry a neutral Badge in carved cards.
  render(<DataPrivacy />);
  expect(screen.getAllByText("Todavía no disponible").every((badge) => badge.classList.contains("ui-badge"))).toBe(true);
  expect(document.querySelectorAll(".ui-card--carved")).toHaveLength(2);
  recipes(); cleanup();

  // The stylesheets: layout only, in the listed rules, text in text roles, one declaration per line.
  const LISTED = {
    auth: [".auth-page", ".auth-brand", ".auth-brand .logo-mark", ".auth-main", ".auth-main h1", ".auth-eyebrow", ".auth-intro", ".auth-card", ".auth-form", ".auth-feedback", ".auth-links", ".auth-guard"],
    account: [".account", ".account-section", ".account-section > h1, .account-section > p", ".account-form", ".account-row", ".account-row + .account-row", ".account-attribution p", ".account-attribution-links", ".account .account-attribution-links a", ".account-sign-out"],
  };
  for (const [name, selectors] of Object.entries(LISTED)) {
    const css = name === "auth" ? readCss("app/auth/auth.css") : readCss("app/account/account.css");
    expect(css.list.map((rule) => rule.selector).filter((selector, index, all) => all.indexOf(selector) === index).sort(), name).toEqual([...selectors].sort());
    for (const declaration of css.declarations.filter((item) => item.prop === "color")) expect(TEXT_COLORS.has(declaration.value) || declaration.value === "var(--text-primary)", declaration.value).toBe(true);
    expect(css.list.filter((rule) => rule.declarations.some((item) => item.value.includes("--surface-sunken"))), name).toEqual([]);
    expect(css.declarations.filter((item) => item.prop.startsWith("outline")), name).toEqual([]);
    expect(css.list.flatMap((rule) => rule.selectors).filter((selector) => /\.ui-/.test(selector)), name).toEqual([]);
    for (const length of css.lengths(["width", "min-width", "max-width"], { places: ["declaration"] }).filter((item) => item.unit === "px")) expect(length.number, name).toBeLessThanOrEqual(390);
  }
  // One declaration per line (D06): the raw text of each sheet, read through injectStyles; onboarding.css is gone.
  for (const style of [injectStyles("app/auth/auth.css"), injectStyles("app/account/account.css")]) {
    for (const line of style.textContent!.split("\n")) expect((line.match(/;/g) ?? []).length, line).toBeLessThanOrEqual(1);
    style.remove();
  }
  expect(() => injectStyles("app/account/onboarding.css")).toThrow();
  const shared = readCss("app/ui/ui.css");
  expect(shared.rules(".ui-control[readonly]", { media: null })).toContainEqual(expect.objectContaining({ background: "var(--surface-muted)", "box-shadow": "none" }));
  expect(shared.rules(".ui-control", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ border: "1px solid var(--border-strong)", "box-shadow": "var(--shadow-carved-sm)" }));
  expect(shared.rules(".ui-button--primary", { media: null, match: "exact" })).toContainEqual(expect.objectContaining({ "box-shadow": "var(--shadow-halo)" }));
});
