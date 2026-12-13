// Nutrición on DESIGN.md v3.0 (DSN-R10, DSN-026): the task contribution of nature-overhaul T08.
// The reviewer's pass at 390 and 1280 px in light and dark is manual and belongs to delivery.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Day } from '../app/nutrition/Day';
import { FoodForm } from '../app/nutrition/FoodForm';
import { RecipeDetail } from '../app/nutrition/RecipeDetail';
import { nutrition } from '../app/nutrition/api';
import type { NutritionDay, RecipeDetail as Recipe } from '../app/nutrition/types';
import { readCss } from './style-helper';

vi.mock('../app/account/ProfileProvider', () => ({ useProfile: () => ({ status: 'ready', profile: { timezone: 'Europe/Madrid' } }) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const entry = { id: 'e', name: 'Avena', source: 'manual', quantity: 50, unit: 'g', kcal: 185, protein: 6.5, carbs: 30, fat: 3.5, fiber: null };
const day: NutritionDay = {
  date: '2026-12-01', readonly: false,
  meals: [{ meal_id: 'm1', name: 'Desayuno', entries: [entry] }, { meal_id: 'm2', name: 'Comida', entries: [] }],
  totals: { kcal: 185, protein: 6.5, carbs: 30, fat: 3.5, fiber: null, fiber_partial: false },
  target: { id: 't', kcal: 2000, protein: 120, carbs: 220, fat: 70, fiber: null, source: 'self', effective_from: '2026-12-01', effective_to: null, coherence_warning: false },
  remaining: { kcal: 1815, protein: 113.5, carbs: 190, fat: 66.5, fiber: null },
} as never;
const values = { kcal: 217, protein: 10.3, carbs: 31.2, fat: 4.3, fiber: null, fiber_partial: false };
const recipe: Recipe = { id: 'r1', name: 'Gachas', servings: 2, ingredients: [{ food_id: 'a', name: 'Avena', quantity: 80, unit: 'g', nutrients: values }], batch: values, per_serving: values } as never;
const TEXT_COLORS = new Set(['var(--text-primary)', 'var(--text-secondary)', 'var(--text-tertiary)', 'var(--action-text)', 'var(--attention-text)', 'inherit']);

test('nutrition_follows_the_v3_recipes', async () => {
  // Día: carved meal cards; Editar and Eliminar differ (secondary and danger).
  vi.spyOn(nutrition, 'day').mockResolvedValue(day);
  render(<Day />);
  const breakfast = await screen.findByRole('region', { name: 'Desayuno' });
  expect(breakfast.classList.contains('nutrition-meal')).toBe(true);
  expect(breakfast.querySelector(':scope > .ui-card.ui-card--carved')).not.toBeNull();
  const edit = within(breakfast).getByRole('button', { name: 'Editar' }), remove = within(breakfast).getByRole('button', { name: 'Eliminar' });
  expect(edit.classList.contains('ui-button--secondary')).toBe(true);
  expect(remove.classList.contains('ui-button--danger')).toBe(true);
  expect(edit.className).not.toBe(remove.className);
  fireEvent.click(remove);
  expect(within(breakfast).getByRole('button', { name: 'Confirmar eliminación' }).classList.contains('ui-button--danger')).toBe(true);
  expect(screen.getByRole('region', { name: 'Resumen del día' })).toBeTruthy();
  // The date strip, the arrows and the picker are placed by the grid of .nutrition-date.
  const strip = screen.getByRole('navigation', { name: 'Días' }), date = strip.parentElement!;
  expect(date.classList.contains('nutrition-date')).toBe(true);
  for (const name of ['Día anterior', 'Día siguiente']) expect(screen.getByRole('link', { name }).parentElement, name).toBe(date);
  cleanup();

  // The summary is a sticky, opaque, raised layer above the meals: nothing shows through it.
  const css = readCss('app/nutrition/nutrition.css');

  // Below 768 px the strip has a row of its own (the full width), so eight 44 px days fit at 390 px
  // without wrapping or scrolling; the arrows and the picker share the next row.
  const areas = (rule: Record<string, string>) => [...(rule['grid-template-areas'] ?? '').matchAll(/"([^"]*)"/g)].map(match => match[1].split(/\s+/));
  const mobile = css.rules('.nutrition-date', { media: '(max-width: 767px)', match: 'exact' }).map(areas).filter(rows => rows.length);
  expect(mobile).toHaveLength(1);
  const stripRows = mobile[0].filter(row => row.includes('strip'));
  expect(stripRows.length).toBeGreaterThan(0);
  for (const row of stripRows) expect(new Set(row)).toEqual(new Set(['strip']));
  expect(mobile[0].flat()).toEqual(expect.arrayContaining(['previous', 'next', 'picker']));
  expect(css.rules('.nutrition-strip', { media: null, match: 'exact' })).toContainEqual(expect.objectContaining({ 'grid-area': 'strip', 'grid-template-columns': 'repeat(auto-fit, minmax(44px, 1fr))', gap: '0' }));
  expect(css.rules('.nutrition-date-previous', { media: null, match: 'exact' })).toContainEqual({ 'grid-area': 'previous' });
  expect(css.rules('.nutrition-date-next', { media: null, match: 'exact' })).toContainEqual({ 'grid-area': 'next' });
  expect(css.rules('.nutrition-strip a', { media: null, match: 'exact' })).toContainEqual(expect.objectContaining({ 'min-height': '44px', 'padding-inline': '0' }));
  expect(css.rules('.nutrition-summary', { media: null, match: 'exact' })).toContainEqual(expect.objectContaining({ position: 'sticky', top: '0', 'z-index': 'var(--z-sticky)', background: 'var(--surface-raised)', 'box-shadow': 'var(--shadow-raised)' }));

  // Invalid fields are shared controls marked aria-invalid, outlined in the danger color.
  render(<FoodForm onCreated={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Crear alimento' }));
  for (const label of ['kcal por 100', 'Proteína por 100', 'Carbohidratos por 100', 'Grasa por 100']) {
    const field = screen.getByLabelText(label);
    expect(field.getAttribute('aria-invalid'), label).toBe('true');
    expect(field.classList.contains('ui-control'), label).toBe(true);
  }
  expect(readCss('app/ui/ui.css').rules('.ui-control[aria-invalid="true"]')).toContainEqual(expect.objectContaining({ 'border-color': 'var(--danger)' }));
  cleanup();

  // The recipe detail has one primary action, and Editar and Eliminar differ.
  vi.spyOn(nutrition, 'recipe').mockResolvedValue(recipe);
  render(<RecipeDetail id="r1" />);
  await screen.findByRole('heading', { name: 'Gachas' });
  const detail = screen.getByRole('region', { name: 'Receta Gachas' });
  expect([...detail.querySelectorAll('.ui-button--primary')].map(node => node.textContent)).toEqual(['Registrar']);
  expect(within(detail).getByRole('link', { name: 'Editar' }).className).not.toMatch(/danger|primary/);
  expect(within(detail).getByRole('button', { name: 'Eliminar' }).classList.contains('ui-button--danger')).toBe(true);

  // The stylesheet: text only in the text, action-text and attention-text roles, no text on
  // surface-sunken, no sideways scroll, no literal z-index and no wide fixed widths.
  for (const declaration of css.declarations.filter(item => item.prop === 'color')) expect(TEXT_COLORS.has(declaration.value), declaration.value).toBe(true);
  expect(css.declarations.filter(item => item.value.includes('--surface-sunken'))).toEqual([]);
  expect(css.declarations.filter(item => item.prop === 'overflow-x' || (item.prop === 'overflow' && /auto|scroll/.test(item.value)))).toEqual([]);
  expect(css.declarations.filter(item => item.prop === 'z-index').map(item => item.value)).toEqual(['var(--z-sticky)']);
  expect(css.lengths(['width']).filter(length => length.unit === 'px' && length.number >= 100)).toEqual([]);
});
