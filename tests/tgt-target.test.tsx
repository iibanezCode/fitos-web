import { readCss, readSource } from './style-helper';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Day } from '../app/nutrition/Day';
import Nutricion from '../app/app/nutricion/page';
import { TargetHistory } from '../app/nutrition/TargetHistory';
import { TargetForm } from '../app/nutrition/TargetForm';
import ObjetivoPage from '../app/app/nutricion/objetivo/page';

const profile = vi.hoisted(() => ({ status: 'ready', profile: { timezone: 'Europe/Madrid' } }));
vi.mock('../app/account/ProfileProvider', () => ({ useProfile: () => profile }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const target = (over: Record<string, unknown> = {}) => ({ id: 't1', kcal: 2400, protein: 160, carbs: 240, fat: 80, fiber: 30, source: 'self', effective_from: '2026-12-09', effective_to: null, coherence_warning: false, ...over });
const entry = { id: 'e', name: 'Avena', source: 'manual', quantity: 100, unit: 'g', kcal: 100, protein: 10, carbs: 20, fat: 5, fiber: null };
const day = (over: Record<string, unknown> = {}) => ({ date: '2026-12-09', readonly: false, meals: [{ meal_id: 'm', name: 'Desayuno', entries: [entry] }], totals: { kcal: 1680, protein: 120, carbs: 170, fat: 47, fiber: null, fiber_partial: false }, target: null, remaining: null, ...over });
const remaining = (over: Record<string, unknown> = {}) => ({ kcal: 720, protein: 40, carbs: 70, fat: 33, fiber: null, ...over });
function stub(responses: unknown[]) { const fetcher = vi.fn(); for (const response of responses) fetcher.mockResolvedValueOnce(response instanceof Response ? response : new Response(JSON.stringify(response))); vi.stubGlobal('fetch', fetcher); return fetcher; }
const fill = (values: Record<string, string>) => { for (const [label, value] of Object.entries(values)) fireEvent.change(screen.getByLabelText(label), { target: { value } }); };

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

test('nutrici_n_shows_d_a_recetas_and_objetivo_as_segments', async () => {
  stub([day(), { target: null }, []]);
  const page = await Nutricion({ searchParams: Promise.resolve({}) });
  render(page);
  const heading = await screen.findByRole('heading', { name: 'Nutrición' });
  const nav = screen.getByRole('navigation', { name: 'Secciones de Nutrición' });
  expect(heading.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(within(nav).getAllByRole('link').map(link => [link.textContent, link.getAttribute('href'), link.getAttribute('aria-current')])).toEqual([['Día', '/app/nutricion', 'page'], ['Recetas', '/app/nutricion/recetas', null], ['Objetivo', '/app/nutricion/objetivo', null]]);
  const content = await screen.findByRole('region', { name: 'Día de nutrición' });
  expect(nav.compareDocumentPosition(content) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.getByRole('navigation', { name: 'Días' })).toBeTruthy();
  cleanup();
  render(<ObjetivoPage/>);
  const objetivoNav = screen.getByRole('navigation', { name: 'Secciones de Nutrición' });
  expect(within(objetivoNav).getByRole('link', { name: 'Día' }).getAttribute('aria-current')).toBeNull();
  expect(within(objetivoNav).getByRole('link', { name: 'Objetivo' }).getAttribute('aria-current')).toBe('page');
  const goal = await screen.findByRole('region', { name: 'Objetivo activo' });
  expect(objetivoNav.compareDocumentPosition(goal) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.queryByRole('navigation', { name: 'Días' })).toBeNull();
});

test('a_target_is_set_from_today', async () => {
  Object.defineProperty(document, 'cookie', { configurable: true, value: 'fitos_csrf=token%20value' });
  const saved = target();
  const fetcher = stub([{ target: null }, [], { target: saved }, { target: saved }, [saved]]);
  render(<ObjetivoPage/>);
  await screen.findByText('Aún no has definido un objetivo');
  fill({ kcal: '2400', 'Proteína': '160', Carbohidratos: '240', Grasa: '80' });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar objetivo' }));
  await waitFor(() => expect(fetcher.mock.calls.map(call => call[0])).toEqual(['/api/nutrition/target', '/api/nutrition/targets', '/api/nutrition/target', '/api/nutrition/target', '/api/nutrition/targets']));
  const active = within(screen.getByRole('region', { name: 'Objetivo activo' }));
  expect(active.getByText(/2400 kcal/)).toBeTruthy();
  expect(active.getByText(/Desde el 9 de diciembre de 2026/)).toBeTruthy();  const put = fetcher.mock.calls.find(call => call[1]?.method === 'PUT')!;
  expect(put[0]).toBe('/api/nutrition/target');
  expect(put[1]).toMatchObject({ headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': 'token value' } });
  expect(JSON.parse(put[1].body)).toEqual({ kcal: 2400, protein: 160, carbs: 240, fat: 80 });
  expect((screen.getByLabelText('kcal') as HTMLInputElement).value).toBe('2400');
});

test('a_target_needs_positive_kcal_and_non_negative_macros', async () => {
  const fetcher = stub([{ target: null }, []]);
  render(<ObjetivoPage/>);
  await screen.findByText('Aún no has definido un objetivo');
  fill({ kcal: '0', 'Proteína': '-5', Grasa: '80' });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar objetivo' }));
  expect(screen.getByLabelText('kcal').getAttribute('aria-invalid')).toBe('true');
  expect(screen.getByLabelText(/^Proteína/).getAttribute('aria-invalid')).toBe('true');
  expect(screen.getByLabelText('Carbohidratos').getAttribute('aria-invalid')).toBe('true');
  expect(screen.getByLabelText('Grasa').getAttribute('aria-invalid')).toBe('false');
  expect(fetcher.mock.calls.every(call => call[1]?.method !== 'PUT')).toBe(true);
  cleanup();
  const rejected = stub([{ target: null }, [], new Response(JSON.stringify({ error: { code: 'invalid_target' } }), { status: 422 })]);
  render(<ObjetivoPage/>);
  await screen.findByText('Aún no has definido un objetivo');
  fill({ kcal: '2400', 'Proteína': '160', Carbohidratos: '240', Grasa: '80' });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar objetivo' }));
  await screen.findByText('Revisa los valores del objetivo. No se ha guardado nada.');
  expect((screen.getByLabelText('kcal') as HTMLInputElement).value).toBe('2400');
  expect(screen.getByText('Aún no has definido un objetivo')).toBeTruthy();
  expect(rejected.mock.calls.some(call => call[1]?.method === 'PUT')).toBe(true);
  cleanup();
  stub([{ target: null }, [], new Response(JSON.stringify({ error: { code: 'invalid_target', fields: ['kcal'] } }), { status: 422 })]);
  render(<ObjetivoPage/>);
  await screen.findByText('Aún no has definido un objetivo');
  fill({ kcal: '2400', 'Proteína': '160', Carbohidratos: '240', Grasa: '80' });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar objetivo' }));
  await waitFor(() => expect(screen.getByLabelText('kcal').getAttribute('aria-invalid')).toBe('true'));
  expect(screen.getByLabelText('Proteína').getAttribute('aria-invalid')).toBe('false');
  expect(screen.getByText('Aún no has definido un objetivo')).toBeTruthy();
});

test('an_incoherent_target_warns_but_saves', async () => {
  const incoherent = target({ kcal: 2000, protein: 100, carbs: 100, fat: 20, coherence_warning: true });
  const fetcher = stub([{ target: null }, [], { target: incoherent }, { target: target({ ...incoherent, coherence_warning: false }) }, [target({ ...incoherent, coherence_warning: false })]]);
  render(<ObjetivoPage/>);
  await screen.findByText('Aún no has definido un objetivo');
  fill({ kcal: '2000', 'Proteína': '100', Carbohidratos: '100', Grasa: '20' });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar objetivo' }));
  await screen.findByText(/más de un 20 % de diferencia/);
  await waitFor(() => expect(fetcher.mock.calls.length).toBe(5));
  expect(screen.getByText(/más de un 20 % de diferencia/)).toBeTruthy();
  const active = screen.getByRole('region', { name: 'Objetivo activo' });
  expect(active.textContent).toContain('2000 kcal · P 100,0 g · C 100,0 g · G 20,0 g');
  expect((screen.getByLabelText('kcal') as HTMLInputElement).value).toBe('2000');
  cleanup();
  stub([{ target: incoherent }, [incoherent]]);
  render(<ObjetivoPage/>);
  await screen.findByText(/Definido por ti/);
  expect(screen.queryByText(/más de un 20 % de diferencia/)).toBeNull();
});

test('objetivo_shows_the_active_target_and_its_history', async () => {
  const older = target({ id: 't0', kcal: 2600, protein: 170, carbs: 260, fat: 90, effective_from: '2026-12-01', effective_to: '2026-12-08' });
  const active = target();
  const newer = target({ id: 't2', kcal: 2200, protein: 150, carbs: 220, fat: 70 });
  const fetcher = stub([{ target: active }, [active, older], { target: newer }, { target: newer }, [newer, active, older]]);
  render(<ObjetivoPage/>);
  await screen.findByText(/Definido por ti/);
  const activeRegion = within(screen.getByRole('region', { name: 'Objetivo activo' }));
  expect(activeRegion.getByText(/2400 kcal/)).toBeTruthy();
  expect(activeRegion.getByText(/Desde el 9 de diciembre de 2026/)).toBeTruthy();
  const history = within(screen.getByRole('region', { name: 'Historial de objetivos' }));
  expect(history.getAllByRole('listitem')).toHaveLength(2);
  expect(history.getAllByRole('listitem')[0].textContent).toContain('2400 kcal');
  fill({ kcal: '2200', 'Proteína': '150', Carbohidratos: '220', Grasa: '70' });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar objetivo' }));
  await waitFor(() => expect(fetcher.mock.calls.length).toBe(5));
  await waitFor(() => expect(within(screen.getByRole('region', { name: 'Historial de objetivos' })).getAllByRole('listitem')).toHaveLength(3));
  const rows = within(screen.getByRole('region', { name: 'Historial de objetivos' })).getAllByRole('listitem');
  expect(rows[0].textContent).toContain('2200 kcal');
  expect(within(screen.getByRole('region', { name: 'Objetivo activo' })).getByText(/2200 kcal/)).toBeTruthy();
});

test('the_day_returns_the_remaining_against_its_target', async () => {
  stub([day({ target: target(), remaining: remaining() })]);
  render(<Day/>);
  const summary = within(await screen.findByRole('region', { name: 'Resumen del día' }));
  expect(summary.getByText('Te quedan 720 kcal')).toBeTruthy();
  expect(summary.getByText('720 kcal')).toBeTruthy();
  expect(summary.getByText('1680 de 2400 kcal')).toBeTruthy();
  expect(summary.getByText('120,0 de 160,0 g')).toBeTruthy();
  expect(summary.getByText('40,0 g')).toBeTruthy();
  expect(summary.getByText('170,0 de 240,0 g')).toBeTruthy();
  expect(summary.getByText('70,0 g')).toBeTruthy();
  expect(summary.getByText('47,0 de 80,0 g')).toBeTruthy();
  expect(summary.getByText('33,0 g')).toBeTruthy();
});

test('an_exceeded_target_is_stated_neutrally', async () => {
  stub([day({ target: target({ kcal: 2000, protein: 100, carbs: 100, fat: 20 }), totals: { kcal: 2130, protein: 105.2, carbs: 100, fat: 20.04, fiber: null, fiber_partial: false }, remaining: { kcal: -130, protein: -5.2, carbs: 0, fat: -0.04, fiber: null } })]);
  render(<Day/>);
  const summary = within(await screen.findByRole('region', { name: 'Resumen del día' }));
  const over = summary.getAllByText('130 kcal por encima');
  expect(over.length).toBe(2);
  expect(over.every(node => !/error|alert|danger/.test(node.className))).toBe(true);
  expect(summary.queryByRole('alert')).toBeNull();
  expect(summary.getByText('5,2 g por encima')).toBeTruthy();
  expect(summary.getAllByText('0,0 g')).toHaveLength(2);
  expect(summary.queryByText(/-130/)).toBeNull();
  expect(summary.queryByText(/-5,2/)).toBeNull();
  cleanup();
  stub([day({ target: target(), remaining: { kcal: -0.3, protein: -0.04, carbs: 1, fat: 1, fiber: null } })]);
  render(<Day/>);
  const rounded = within(await screen.findByRole('region', { name: 'Resumen del día' }));
  expect(rounded.getByText('Te quedan 0 kcal')).toBeTruthy();
  expect(rounded.getByText('0,0 g')).toBeTruthy();
  expect(rounded.queryByText(/por encima/)).toBeNull();
});

test('an_empty_day_with_a_target_shows_the_full_target', async () => {
  stub([day({ meals: [{ meal_id: 'm', name: 'Desayuno', entries: [] }], totals: null, target: target(), remaining: remaining({ kcal: 2400, protein: 160, carbs: 240, fat: 80, fiber: null }) })]);
  render(<Day/>);
  const summary = within(await screen.findByRole('region', { name: 'Resumen del día' }));
  expect(summary.getByText('Te quedan 2400 kcal')).toBeTruthy();
  expect(summary.getByText('2400 kcal')).toBeTruthy();
  expect(summary.getByText('160,0 g')).toBeTruthy();
  expect(summary.queryByText(/de 2400/)).toBeNull();
  expect(summary.queryByText('0 kcal')).toBeNull();
  expect(summary.queryByText('Fibra')).toBeNull();
});

test('without_a_target_d_a_shows_a_quiet_link', async () => {
  stub([day()]);
  render(<Day/>);
  const summary = within(await screen.findByRole('region', { name: 'Resumen del día' }));
  expect(summary.getByText('1680 kcal')).toBeTruthy();
  expect(summary.getByText('120,0 g')).toBeTruthy();
  expect(summary.getByRole('link', { name: 'Definir objetivo' }).getAttribute('href')).toBe('/app/nutricion/objetivo');
  expect(summary.queryByText(/Te quedan/)).toBeNull();
  expect(summary.queryByText(/por encima/)).toBeNull();
  expect(summary.queryByText(/de /)).toBeNull();
});

test('past_days_keep_the_target_they_had', async () => {
  const fetcher = vi.fn((url: string) => {
    if (url.includes('2026-12-05')) return Promise.resolve(new Response(JSON.stringify(day({ date: '2026-12-05', target: target({ effective_from: '2026-12-01' }), remaining: remaining({ kcal: 2400 }) }))));
    if (url.includes('2026-12-09')) return Promise.resolve(new Response(JSON.stringify(day({ target: target({ kcal: 2200 }), remaining: remaining({ kcal: 2200 }) }))));
    return Promise.resolve(new Response(JSON.stringify(day({ date: '2026-11-30', target: null, remaining: null }))));
  });
  vi.stubGlobal('fetch', fetcher);
  render(<Day selectedDate="2026-12-05"/>);
  expect(within(await screen.findByRole('region', { name: 'Resumen del día' })).getByText('Te quedan 2400 kcal')).toBeTruthy();
  cleanup();
  render(<Day selectedDate="2026-12-09"/>);
  expect(within(await screen.findByRole('region', { name: 'Resumen del día' })).getByText('Te quedan 2200 kcal')).toBeTruthy();
  cleanup();
  render(<Day selectedDate="2026-11-30"/>);
  const plain = within(await screen.findByRole('region', { name: 'Resumen del día' }));
  expect(plain.getByRole('link', { name: 'Definir objetivo' })).toBeTruthy();
  expect(plain.queryByText(/Te quedan/)).toBeNull();
  expect(fetcher.mock.calls.map(call => call[0])).toEqual(['/api/nutrition/day?date=2026-12-05', '/api/nutrition/day?date=2026-12-09', '/api/nutrition/day?date=2026-11-30']);
});

test('objetivo_and_the_d_a_summary_work_at_three_widths', async () => {
  expect(readCss('app/nutrition/nutrition.css').rules('.nutrition-summary')).toContainEqual(expect.objectContaining({ position: 'sticky', top: '0' }));
  stub([day({ target: target(), remaining: remaining({ fiber: 12 }) })]);
  render(<Day/>);
  const summary = within(await screen.findByRole('region', { name: 'Resumen del día' }));
  expect(summary.getByText('Te quedan 720 kcal')).toBeTruthy();
  const button = summary.getByRole('button', { name: 'Ver detalle' });
  const detail = summary.getByText('Energía').closest('dl')!;
  expect(detail.getAttribute('data-collapsed')).toBe('true');
  expect(button.getAttribute('aria-expanded')).toBe('false');
  fireEvent.click(button);
  expect(button.getAttribute('aria-expanded')).toBe('true');
  expect(detail.getAttribute('data-collapsed')).toBeNull();
  expect(summary.getByText('12,0 g de fibra')).toBeTruthy();
  cleanup();
  stub([day({ target: target({ fiber: null }), totals: { ...day().totals, fiber: 5, fiber_partial: true }, remaining: remaining() })]);
  render(<Day/>);
  const withoutRemainingFiber = within(await screen.findByRole('region', { name: 'Resumen del día' }));
  expect(withoutRemainingFiber.getByText('5,0 g')).toBeTruthy();
  expect(withoutRemainingFiber.queryByText(/de fibra/)).toBeNull();
  cleanup();
  stub([day()]);
  render(<Day/>);
  await screen.findByRole('region', { name: 'Resumen del día' });
  expect(screen.queryByText(/Te quedan/)).toBeNull();
  expect(screen.queryByRole('button', { name: 'Ver detalle' })).toBeNull();
});

test('the_day_summary_is_one_line_on_mobile', async () => {
  const css = readCss('app/nutrition/nutrition.css');
  expect(css.rules('.nutrition-summary')).toContainEqual(expect.objectContaining({ position: 'sticky', top: '0' }));
  expect(css.blocks('(min-width: 768px)').map(block => block.list.map(rule => [rule.selector, rule.props]))).toContainEqual([['.nutrition-summary-toggle', { display: 'none' }]]);
  const mobile = css.blocks('(max-width: 767px)').find(block => block.uses('.nutrition-summary-title'))!;
  expect(mobile).toBeTruthy();
  const title = mobile.rules('.nutrition-summary .nutrition-summary-title');
  expect(title).toContainEqual(expect.objectContaining({ position: 'absolute' }));
  expect(title.some(props => Object.entries(props).some(([prop, value]) => prop.includes('clip') || value.includes('clip')))).toBe(true);
  expect(mobile.rules('.nutrition-summary-line')).toContainEqual(expect.objectContaining({ 'flex-wrap': 'nowrap' }));
  expect(mobile.rules('.nutrition-summary-line strong')).toContainEqual(expect.objectContaining({ 'min-width': '0', overflow: 'hidden', 'text-overflow': 'ellipsis', 'white-space': 'nowrap' }));
  expect(mobile.rules('.nutrition-summary')).toContainEqual(expect.objectContaining({ 'max-height': '60vh', 'overflow-y': 'auto' }));
  stub([day({ target: target(), remaining: remaining() })]);
  render(<Day/>);
  const summary = within(await screen.findByRole('region', { name: 'Resumen del día' }));
  expect(summary.getByRole('heading', { name: 'Resumen del día' }).className).toBe('nutrition-summary-title');
  expect(summary.getByRole('button', { name: 'Ver detalle' })).toBeTruthy();
  expect(summary.getByText('Energía').closest('dl')!.getAttribute('data-collapsed')).toBe('true');
  cleanup();
  stub([day()]);
  render(<Day/>);
  const plain = within(await screen.findByRole('region', { name: 'Resumen del día' }));
  expect(plain.getByRole('heading', { name: 'Resumen del día' }).className).toBe('');
});

test('the_objetivo_route_loads_the_nutrition_styles', () => {
  expect(readSource('app/nutrition/Objetivo.tsx').imports).toContain('./nutrition.css');
  const css = readCss('app/nutrition/nutrition.css');
  for (const selector of ['.nutrition-target-form', '.nutrition-target-history li']) expect(css.uses(selector), selector).toBe(true);
  // The form's fields and button come from app/ui (the lock forbids input and button selectors in nutrition.css).
  const form = readSource('app/nutrition/TargetForm.tsx');
  expect(form.imports).toContain('../ui');
  expect(form.elementsNamed('NumberField').length).toBeGreaterThan(0);
  expect(form.elementsNamed('Button').length).toBeGreaterThan(0);
  expect([...form.elementsNamed('input'), ...form.elementsNamed('button')]).toEqual([]);
  const { container } = render(<TargetForm target={null} onSaved={vi.fn()} />);
  expect(container.querySelectorAll('.ui-number-field .ui-control')).toHaveLength(5);
  const submit = screen.getByRole('button', { name: 'Guardar objetivo' });
  expect(submit.classList.contains('ui-button')).toBe(true);
  expect(submit.getAttribute('type')).toBe('submit');
});

test('the_target_history_separates_values_and_dates', () => {
  const css = readCss('app/nutrition/nutrition.css');
  const blocks = css.blocks('(max-width: 767px)').filter(block => block.uses('.nutrition-target-history'));
  expect(blocks).toHaveLength(1);
  expect(blocks[0].uses('.nutrition-summary-title')).toBe(false);
  expect(blocks[0].rules('.nutrition-target-history li')).toContainEqual(expect.objectContaining({ 'flex-direction': 'column', gap: 'var(--space-xs)' }));
  const { container } = render(<TargetHistory targets={[target() as never]} />);
  const item = container.querySelector('li')!;
  expect([...item.children].map(child => child.tagName)).toEqual(['SPAN', 'SPAN', 'SPAN']);
  expect(item.children[0].textContent).toContain('kcal');
  expect(item.children[1].textContent).toMatch(/^Desde el /);
  expect(item.children[2].textContent).toBe('Activo');
});
