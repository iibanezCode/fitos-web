import { readCss } from './style-helper';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, afterEach, expect, test, vi } from 'vitest';
import { FoodSearch } from '../app/nutrition/FoodSearch';
import { RecipeDetail } from '../app/nutrition/RecipeDetail';
import { recipeProblems, type DraftIngredient } from '../app/nutrition/recipePreview';
import { nutrition } from '../app/nutrition/api';
import { Day } from '../app/nutrition/Day';
import { todayIn } from '../app/nutrition/date';
import { kcal } from '../app/nutrition/format';
import type { Food, RecipeDetail as Recipe, RecipeNutrients } from '../app/nutrition/types';
import RecetasPage from '../app/app/nutricion/recetas/page';
import NuevaRecetaPage from '../app/app/nutricion/recetas/nueva/page';
import RecetaPage from '../app/app/nutricion/recetas/[id]/page';
import EditarRecetaPage from '../app/app/nutricion/recetas/[id]/editar/page';

const profile = vi.hoisted(() => ({ status: 'ready', profile: { timezone: 'Europe/Madrid' } }));
const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('../app/account/ProfileProvider', () => ({ useProfile: () => profile }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const avena: Food = { id: 'avena', name: 'Avena', basis: 'g', kcal: 370, protein: 13, carbs: 60, fat: 7, fiber: null, serving_size: null, source: 'manual' };
const leche: Food = { id: 'leche', name: 'Leche', basis: 'ml', kcal: 46, protein: 3.4, carbs: 4.8, fat: 1, fiber: null, serving_size: null, source: 'manual' };
const yogur: Food = { id: 'yogur', name: 'Yogur', basis: 'g', kcal: 60, protein: 5, carbs: 6, fat: 2, fiber: null, serving_size: 125, source: 'manual' };
const nutrients = (over: Partial<RecipeNutrients> = {}): RecipeNutrients => ({ kcal: 217, protein: 10.3, carbs: 31.2, fat: 4.3, fiber: null, fiber_partial: false, ...over });
const detail = (over: Partial<Recipe> = {}): Recipe => ({
  id: 'r1', name: 'Gachas', servings: 2,
  ingredients: [
    { food_id: 'avena', name: 'Avena', quantity: 80, unit: 'g', nutrients: nutrients({ kcal: 296, protein: 10.4, carbs: 48, fat: 5.6 }) },
    { food_id: 'leche', name: 'Leche', quantity: 300, unit: 'ml', nutrients: nutrients({ kcal: 138, protein: 10.2, carbs: 14.4, fat: 3 }) },
  ],
  batch: nutrients({ kcal: 434, protein: 20.6, carbs: 62.4, fat: 8.6 }),
  per_serving: nutrients(),
  ...over,
});
const summary = (over: Record<string, unknown> = {}) => ({ id: 'r1', name: 'Gachas', servings: 2, ingredient_count: 2, per_serving: nutrients(), ...over });
const day = (over: Record<string, unknown> = {}) => ({ date: todayIn('Europe/Madrid'), readonly: false, meals: [], totals: null, target: null, remaining: null, ...over });
function stub(responses: (unknown | Response)[]) {
  const fetcher = vi.fn();
  for (const response of responses) fetcher.mockResolvedValueOnce(response instanceof Response ? response : new Response(JSON.stringify(response)));
  vi.stubGlobal('fetch', fetcher);
  return fetcher;
}
const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => router.push.mockReset());
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

test('recetas_lists_the_member_s_recipes_with_an_empty_state', async () => {
  const empty = stub([[]]);
  render(<RecetasPage />);
  await screen.findByText('Aún no hay recetas');
  expect(empty.mock.calls[0][0]).toBe('/api/nutrition/recipes');
  const create = screen.getByRole('link', { name: 'Crear receta' });
  expect(create.getAttribute('href')).toBe('/app/nutricion/recetas/nueva');
  cleanup();

  stub([[summary({ id: 'r1', name: 'Arroz', servings: 4, ingredient_count: 3, per_serving: nutrients({ kcal: 410 }) }), summary({ id: 'r2', name: 'Gachas', servings: 2, ingredient_count: 2 })]]);
  render(<RecetasPage />);
  const region = await screen.findByRole('region', { name: 'Recetas' });
  const rows = within(region).getAllByRole('listitem');
  expect(rows.map(row => row.querySelector('a')?.textContent)).toEqual(['Arroz', 'Gachas']);
  expect(rows[0].textContent).toContain('4,0 raciones · 3 ingredientes');
  expect(rows[0].textContent).toContain('410 kcal / ración');
  expect(within(rows[1]).getByRole('link', { name: 'Gachas' }).getAttribute('href')).toBe('/app/nutricion/recetas/r2');
});

test('per_serving_values_divide_the_batch_from_unrounded_values', async () => {
  stub([detail({ servings: 3, batch: nutrients({ kcal: 370, protein: 13, carbs: 60, fat: 7 }), per_serving: nutrients({ kcal: 123.3333, protein: 4.3333, carbs: 20, fat: 2.3333 }) })]);
  render(<RecipeDetail id="r1" />);
  const region = await screen.findByRole('region', { name: 'Por ración' });
  expect(region.textContent).toContain('123 kcal');
  expect(region.textContent).toContain('P 4,3 g');
  expect(region.textContent).toContain('C 20,0 g');
  expect(region.textContent).toContain('G 2,3 g');
  expect(region.textContent).not.toContain('185 kcal');
});

test('a_recipe_is_created_from_the_member_s_foods', async () => {
  const fetcher = stub([[avena, leche], detail()]);
  render(<NuevaRecetaPage />);
  await screen.findByRole('heading', { name: 'Nueva receta' });
  fill('Nombre', 'Gachas');
  fill('Raciones', '2');
  click('Continuar');
  await screen.findByRole('button', { name: 'Añadir Avena' });
  click('Añadir Avena');
  fill('Cantidad de Avena', '80');
  click('Añadir Leche');
  fill('Cantidad de Leche', '300');
  const preview = screen.getByRole('region', { name: 'Vista previa de la receta' });
  expect(preview.textContent).toContain('434 kcal');
  expect(preview.textContent).toContain('217 kcal');
  click('Continuar');
  click('Guardar receta');
  await waitFor(() => expect(router.push).toHaveBeenCalledWith('/app/nutricion/recetas/r1'));
  const post = fetcher.mock.calls.find(call => call[1]?.method === 'POST')!;
  expect(post[0]).toBe('/api/nutrition/recipes');
  expect(JSON.parse(post[1].body)).toEqual({ name: 'Gachas', servings: 2, ingredients: [{ food_id: 'avena', quantity: 80, unit: 'g' }, { food_id: 'leche', quantity: 300, unit: 'ml' }] });
});

test('an_invalid_recipe_is_rejected', async () => {
  const fetcher = stub([[avena, leche]]);
  render(<NuevaRecetaPage />);
  await screen.findByRole('heading', { name: 'Nueva receta' });
  expect((screen.getByRole('button', { name: 'Continuar' }) as HTMLButtonElement).disabled).toBe(true);
  fill('Nombre', 'Gachas');
  fill('Raciones', '0');
  expect((screen.getByRole('button', { name: 'Continuar' }) as HTMLButtonElement).disabled).toBe(true);
  fill('Raciones', '101');
  expect((screen.getByRole('button', { name: 'Continuar' }) as HTMLButtonElement).disabled).toBe(true);
  fill('Raciones', '2');
  click('Continuar');
  await screen.findByRole('button', { name: 'Añadir Avena' });
  expect((screen.getByRole('button', { name: 'Continuar' }) as HTMLButtonElement).disabled).toBe(true);
  click('Añadir Avena');
  expect(screen.queryByRole('button', { name: 'Añadir Avena' })).toBeNull();
  fill('Cantidad de Avena', '0');
  expect((screen.getByRole('button', { name: 'Continuar' }) as HTMLButtonElement).disabled).toBe(true);
  fill('Cantidad de Avena', '50');
  fireEvent.change(screen.getByLabelText('Unidad de Avena'), { target: { value: 'ml' } });
  expect((screen.getByRole('button', { name: 'Continuar' }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(screen.getByLabelText('Unidad de Avena'), { target: { value: 'g' } });
  expect((screen.getByRole('button', { name: 'Continuar' }) as HTMLButtonElement).disabled).toBe(false);

  const thirtyOne: DraftIngredient[] = Array.from({ length: 31 }, (_, index) => ({ food: { ...avena, id: `f${index}`, name: `Alimento ${index}` }, quantity: 10, unit: 'g' }));
  expect(recipeProblems('Gachas', 2, thirtyOne)).toContain('ingredients');
  expect(recipeProblems('', 0, [])).toEqual(expect.arrayContaining(['name', 'servings', 'ingredients']));

  click('Continuar');
  fetcher.mockResolvedValueOnce(new Response(JSON.stringify({ error: { code: 'name_taken', fields: ['name'] } }), { status: 422 }));
  click('Guardar receta');
  const name = await screen.findByDisplayValue('Gachas');
  await waitFor(() => expect(name.getAttribute('aria-invalid')).toBe('true'));
  expect(screen.getByText('Revisa los campos marcados. No se ha guardado nada.')).toBeTruthy();
  expect((name as HTMLInputElement).value).toBe('Gachas');
  expect(router.push).not.toHaveBeenCalled();
});

test('the_editor_previews_the_recipe_before_saving', async () => {
  stub([[avena, leche]]);
  render(<NuevaRecetaPage />);
  await screen.findByRole('heading', { name: 'Nueva receta' });
  fill('Nombre', 'Gachas');
  click('Continuar');
  await screen.findByRole('button', { name: 'Añadir Avena' });
  click('Añadir Avena');
  fill('Cantidad de Avena', '80');
  let preview = screen.getByRole('region', { name: 'Vista previa de la receta' });
  expect(preview.textContent).toContain('296 kcal');
  expect(preview.textContent).toContain('148 kcal');
  fill('Cantidad de Avena', '100');
  preview = screen.getByRole('region', { name: 'Vista previa de la receta' });
  expect(preview.textContent).toContain('370 kcal');
  expect(preview.textContent).toContain('185 kcal');
  click('Atrás');
  fill('Raciones', '5');
  click('Continuar');
  preview = screen.getByRole('region', { name: 'Vista previa de la receta' });
  expect(preview.textContent).toContain('74 kcal');
  expect(screen.getByRole('list', { name: 'Pasos de la receta' })).toBeTruthy();
  cleanup();

  vi.spyOn(nutrition, 'foods').mockResolvedValue([{ ...avena, kcal: Number.NaN }, yogur]);
  render(<NuevaRecetaPage />);
  await screen.findByRole('heading', { name: 'Nueva receta' });
  fill('Nombre', 'Yogur');
  click('Continuar');
  await screen.findByRole('button', { name: 'Añadir Yogur' });
  expect(screen.queryByRole('button', { name: 'Añadir Avena' })).toBeNull();
});

test('recipe_screens_are_addressable_by_url', async () => {
  const list = stub([[summary()]]);
  render(<RecetasPage />);
  await screen.findByRole('link', { name: 'Gachas' });
  expect(list.mock.calls[0][0]).toBe('/api/nutrition/recipes');
  cleanup();

  const editor = stub([[avena]]);
  render(<NuevaRecetaPage />);
  await screen.findByRole('region', { name: 'Editor de receta' });
  expect(editor.mock.calls[0][0]).toBe('/api/nutrition/foods?q=');
  cleanup();

  for (const name of ['Gachas', 'Gachas']) {
    const fetcher = stub([detail({ name })]);
    render(await RecetaPage({ params: Promise.resolve({ id: 'r1' }) }));
    await screen.findByRole('heading', { name });
    expect(fetcher.mock.calls[0][0]).toBe('/api/nutrition/recipes/r1');
    cleanup();
  }

  const edit = stub([[avena, leche], detail()]);
  render(await EditarRecetaPage({ params: Promise.resolve({ id: 'r1' }) }));
  const field = await screen.findByLabelText('Nombre');
  expect((field as HTMLInputElement).value).toBe('Gachas');
  expect(edit.mock.calls.map(call => call[0])).toEqual(['/api/nutrition/foods?q=', '/api/nutrition/recipes/r1']);
});

test('recipe_lifecycle_actions_edit_duplicate_and_delete', async () => {
  const updated = detail({ ingredients: [{ food_id: 'avena', name: 'Avena', quantity: 100, unit: 'g', nutrients: nutrients({ kcal: 370, protein: 13, carbs: 60, fat: 7 }) }, detail().ingredients[1]], batch: nutrients({ kcal: 508, protein: 23.2, carbs: 74.4, fat: 10 }) });
  const edit = stub([[avena, leche], detail(), updated]);
  render(await EditarRecetaPage({ params: Promise.resolve({ id: 'r1' }) }));
  await screen.findByLabelText('Nombre');
  click('Continuar');
  await screen.findByLabelText('Cantidad de Avena');
  fill('Cantidad de Avena', '100');
  click('Continuar');
  click('Guardar receta');
  await waitFor(() => expect(router.push).toHaveBeenCalledWith('/app/nutricion/recetas/r1'));
  const patch = edit.mock.calls.find(call => call[1]?.method === 'PATCH')!;
  expect(patch[0]).toBe('/api/nutrition/recipes/r1');
  expect(JSON.parse(patch[1].body)).toEqual({ name: 'Gachas', servings: 2, ingredients: [{ food_id: 'avena', quantity: 100, unit: 'g' }, { food_id: 'leche', quantity: 300, unit: 'ml' }] });
  cleanup();
  stub([updated]);
  render(<RecipeDetail id="r1" />);
  const ingredients = await screen.findByRole('region', { name: 'Ingredientes' });
  expect(ingredients.textContent).toContain('100,0 g');
  cleanup();

  const duplicate = stub([detail(), detail({ id: 'r2', name: 'Gachas (copia)' })]);
  render(<RecipeDetail id="r1" />);
  await screen.findByRole('heading', { name: 'Gachas' });
  click('Duplicar');
  await waitFor(() => expect(router.push).toHaveBeenCalledWith('/app/nutricion/recetas/r2'));
  expect(duplicate.mock.calls.find(call => call[1]?.method === 'POST')![0]).toBe('/api/nutrition/recipes/r1/duplicate');
  cleanup();

  const remove = stub([detail(), new Response(null, { status: 204 })]);
  render(<RecipeDetail id="r1" />);
  await screen.findByRole('heading', { name: 'Gachas' });
  click('Eliminar');
  expect(screen.getByText('¿Eliminar la receta?')).toBeTruthy();
  click('Cancelar');
  expect(remove.mock.calls.some(call => call[1]?.method === 'DELETE')).toBe(false);
  click('Eliminar');
  click('Confirmar eliminación');
  await waitFor(() => expect(router.push).toHaveBeenCalledWith('/app/nutricion/recetas'));
  expect(remove.mock.calls.find(call => call[1]?.method === 'DELETE')![0]).toBe('/api/nutrition/recipes/r1');
});

test('a_recipe_is_logged_by_servings_as_a_snapshot', async () => {
  const today = todayIn('Europe/Madrid');
  const saved = { id: 'e1', name: 'Gachas', source: 'manual', quantity: 0.5, unit: 'serving', recipe_id: 'r1', kcal: 108.5, protein: 5.15, carbs: 15.6, fat: 2.15, fiber: null, date: today, meal_id: 'breakfast' };
  const fetcher = stub([detail(), [{ id: 'breakfast', name: 'Desayuno', position: 0 }], saved]);
  render(<RecipeDetail id="r1" />);
  await screen.findByRole('heading', { name: 'Gachas' });
  click('Registrar');
  const dialog = await screen.findByRole('dialog', { name: 'Registrar receta' });
  fill('Raciones', '0.5');
  expect(dialog.textContent).toContain(`${kcal(108.5)} kcal`);
  click('Guardar en el día');
  await waitFor(() => expect(router.push).toHaveBeenCalledWith(`/app/nutricion?fecha=${today}`));
  const post = fetcher.mock.calls.find(call => call[0] === '/api/nutrition/entries/recipe')!;
  expect(post[1].method).toBe('POST');
  expect(JSON.parse(post[1].body)).toEqual({ date: today, meal_id: 'breakfast', recipe_id: 'r1', servings: 0.5 });
  cleanup();

  stub([day({ meals: [{ meal_id: 'breakfast', name: 'Desayuno', entries: [saved] }] })]);
  render(<Day selectedDate={today} />);
  const meal = await screen.findByRole('region', { name: 'Desayuno' });
  expect(within(meal).getByText('Gachas')).toBeTruthy();
  expect(within(meal).getByText('Receta')).toBeTruthy();
  expect(meal.textContent).toContain('0,5 raciones');
});

test('a_recipe_is_logged_from_its_detail', async () => {
  const today = todayIn('Europe/Madrid');
  const saved = { id: 'e2', name: 'Gachas', source: 'manual', quantity: 1.5, unit: 'serving', recipe_id: 'r1', kcal: 325.5, protein: 15.45, carbs: 46.8, fat: 6.45, fiber: null, date: today, meal_id: 'lunch' };
  const fetcher = stub([detail(), [{ id: 'breakfast', name: 'Desayuno', position: 0 }, { id: 'lunch', name: 'Comida', position: 1 }], saved]);
  render(<RecipeDetail id="r1" />);
  await screen.findByRole('heading', { name: 'Gachas' });
  click('Registrar');
  const dialog = await screen.findByRole('dialog', { name: 'Registrar receta' });
  fill('Raciones', '1.5');
  fireEvent.change(within(dialog).getByLabelText('Comida'), { target: { value: 'lunch' } });
  expect(dialog.textContent).toContain(`${kcal(325.5)} kcal`);
  click('Guardar en el día');
  await waitFor(() => expect(router.push).toHaveBeenCalledWith(`/app/nutricion?fecha=${today}`));
  const post = fetcher.mock.calls.find(call => call[0] === '/api/nutrition/entries/recipe')!;
  expect(JSON.parse(post[1].body)).toEqual({ date: today, meal_id: 'lunch', recipe_id: 'r1', servings: 1.5 });
  cleanup();

  stub([day({ meals: [{ meal_id: 'lunch', name: 'Comida', entries: [saved] }] })]);
  render(<Day selectedDate={today} />);
  const meal = await screen.findByRole('region', { name: 'Comida' });
  expect(within(meal).getByText('Gachas')).toBeTruthy();
  expect(meal.textContent).toContain('1,5 raciones');
});

test('a_food_used_by_a_recipe_cannot_be_deleted', async () => {
  const fetcher = stub([[avena, leche], new Response(JSON.stringify({ error: { code: 'food_in_recipe', recipes: ['Gachas', 'Tortitas'] } }), { status: 409 })]);
  render(<FoodSearch onChoose={vi.fn()} />);
  await screen.findByText('Avena');
  const row = screen.getByText('Avena').closest('li')!;
  fireEvent.click(within(row).getByRole('button', { name: 'Eliminar' }));
  fireEvent.click(within(row).getByRole('button', { name: 'Confirmar eliminación' }));
  await screen.findByText(/Gachas y Tortitas/);
  expect(fetcher.mock.calls.find(call => call[1]?.method === 'DELETE')![0]).toBe('/api/nutrition/foods/avena');
  expect(screen.getByText('Avena')).toBeTruthy();
});

test('recetas_and_its_editor_work_at_three_widths', async () => {
  const css = readCss('app/nutrition/nutrition.css');
  expect(css.atRules).toContain('@media (max-width: 767px)');
  expect(css.rules('.nutrition-recipe-ingredients li', { match: 'exact' })).toContainEqual({ 'grid-template-columns': '1fr' });
  expect(css.rules('.nutrition-recipe-ingredient', { match: 'exact' })).toContainEqual({ 'grid-template-columns': '1fr' });
  for (const length of css.lengths(prop => prop === 'width' || (prop.endsWith('-width') && prop !== 'min-width' && prop !== 'max-width')).filter(item => item.unit === 'px')) expect(length.number).toBeLessThanOrEqual(390);

  stub([[summary()]]);
  render(<RecetasPage />);
  const list = await screen.findByRole('region', { name: 'Recetas' });
  expect(within(list).getAllByRole('listitem')).toHaveLength(1);
  cleanup();

  stub([[avena]]);
  render(<NuevaRecetaPage />);
  const editor = await screen.findByRole('region', { name: 'Editor de receta' });
  expect(within(editor).getByRole('list', { name: 'Pasos de la receta' })).toBeTruthy();
  expect(within(editor).getAllByRole('listitem').filter(item => item.textContent?.includes('Nombre y raciones'))).toHaveLength(1);
  expect(within(editor).getByLabelText('Nombre')).toBeTruthy();
  expect(within(editor).getByLabelText('Raciones')).toBeTruthy();
  cleanup();

  stub([detail(), [{ id: 'breakfast', name: 'Desayuno', position: 0 }]]);
  render(<RecipeDetail id="r1" />);
  await screen.findByRole('heading', { name: 'Gachas' });
  click('Registrar');
  const dialog = await screen.findByRole('dialog', { name: 'Registrar receta' });
  expect(within(dialog).getByLabelText('Raciones')).toBeTruthy();
  expect(within(dialog).getByLabelText('Comida')).toBeTruthy();
  expect(within(dialog).getByRole('button', { name: 'Cancelar' })).toBeTruthy();
  expect(within(dialog).getByRole('button', { name: 'Guardar en el día' })).toBeTruthy();
});
