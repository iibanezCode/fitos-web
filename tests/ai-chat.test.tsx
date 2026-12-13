import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { ActionCard, Messages } from '../app/assistant/Messages';
import { Assistant } from '../app/assistant/Assistant';
import { assistant } from '../app/assistant/api';
import { injectStyles, readCss } from './style-helper';
import type { MealAction } from '../app/assistant/types';
import type { AssistantMessage } from '../app/assistant/types';

vi.mock('../app/account/ProfileProvider', () => ({ useProfile: () => ({ profile: { timezone: 'Europe/Madrid' } }) }));
const base: AssistantMessage = { id: 'm1', role: 'assistant', text: 'Aquí están tus datos', range: null, facts: [], sources: [], refusal: null, action: null };
it('a_workout_question_is_answered_with_figures_and_range', () => {
  render(<Messages messages={[{ ...base, range: { from: '2026-12-01', to: '2026-12-08' }, facts: [{ label: 'Sesiones', value: 8, unit: 'sesiones' }], sources: [{ kind: 'workout', id: 'w1' }, { kind: 'workout', id: 'w2' }] }]} />);
  expect(screen.getByText('del 01/12/2026 al 08/12/2026')).toBeTruthy();
  expect(screen.getByText('8 sesiones')).toBeTruthy();
  expect(within(screen.getByLabelText('Fuentes')).getAllByText('Entreno')).toHaveLength(2);
});
it('figures_and_sources_are_rebuilt_on_the_server', () => {
  const { container } = render(<Messages messages={[{ ...base, text: '<b>99</b> [enlace](https://example.test) https://example.test', facts: [{ label: 'Real', value: 1, unit: null }], sources: [{ kind: 'workout', id: 'w1' }, { kind: 'workout', id: 'w1' }] }]} />);
  expect(screen.getByText(/<b>99<\/b>/)).toBeTruthy();
  expect(container.querySelector('.assistant-message a, .assistant-message b, .assistant-message img')).toBeNull();
  expect(screen.getByText('1')).toBeTruthy();
  expect(within(screen.getByLabelText('Fuentes')).getAllByText('Entreno')).toHaveLength(2);
});
it('figures_follow_the_es_es_rules', () => {
  render(<Messages messages={[{ ...base, text: 'Almendras', facts: [{ label: 'Almendras', value: 1234.5, unit: 'kcal' }], range: { from: '2026-12-08', to: '2026-12-08' }, sources: [{ kind: 'nutrition_day', date: '2026-12-08' }] }]} />);
  expect(screen.getByText('1.234,5 kcal')).toBeTruthy();
  expect(screen.getByText('del 08/12/2026 al 08/12/2026')).toBeTruthy();
  expect(screen.getByText('Nutrición · 08/12/2026')).toBeTruthy();
  expect(screen.getAllByText('Almendras')).toHaveLength(2);
});

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const proposal: MealAction = { id: 'm1', type: 'log_meal', status: 'pending', payload: { date: '2026-12-08', meal_id: 'breakfast', entries: [{ food_id: 'f1', name: 'Yogur', quantity: 150, unit: 'g', kcal: 120, protein: 7.5, carbs: 10.5, fat: 4.5, fiber: null }], unmatched: [] } };
it('descartar_asks_with_a_confirmation_dialog', async () => {
  const confirm = vi.fn(() => true);
  vi.stubGlobal('confirm', confirm);
  vi.spyOn(assistant, 'getAction').mockResolvedValue(proposal);
  const discard = vi.spyOn(assistant, 'discardAction').mockResolvedValue();
  render(<ActionCard value={proposal} />);
  const card = screen.getByRole('region', { name: 'Acción propuesta' });
  const opener = await within(card).findByRole('button', { name: 'Descartar' });
  fireEvent.click(opener);
  const dialog = screen.getByRole('dialog', { name: '¿Descartar esta propuesta?' });
  expect(within(dialog).getByRole('button', { name: 'Cancelar' })).toBeTruthy();
  expect(within(dialog).getByRole('button', { name: 'Descartar' })).toBeTruthy();
  expect(discard).not.toHaveBeenCalled();
  // Cancelling keeps the proposal and returns focus to Descartar.
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(discard).not.toHaveBeenCalled();
  expect(within(card).getByRole('link', { name: 'Revisar' })).toBeTruthy();
  expect(document.activeElement).toBe(within(card).getByRole('button', { name: 'Descartar' }));
  // Confirming discards it.
  fireEvent.click(within(card).getByRole('button', { name: 'Descartar' }));
  fireEvent.click(within(screen.getByRole('dialog', { name: '¿Descartar esta propuesta?' })).getByRole('button', { name: 'Descartar' }));
  await waitFor(() => expect(discard).toHaveBeenCalledTimes(1));
  expect(discard).toHaveBeenCalledWith('m1');
  expect(await within(card).findByText('Descartada')).toBeTruthy();
  expect(within(card).queryByRole('link', { name: 'Revisar' })).toBeNull();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(confirm).not.toHaveBeenCalled();
});

// ---- nature-overhaul T11: reading and writing in the chat (AIA-R10) ----

const answer = (body: unknown, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;
const summary = (id: string, title: string) => ({ id, title, last_message_at: '2026-12-08T10:00:00Z' });
const thread = (prefix: string, count: number): AssistantMessage[] => Array.from({ length: count }, (_, i) => ({ ...base, id: `${prefix}-${i + 1}`, role: i % 2 ? 'assistant' : 'user', text: `${prefix} mensaje ${i + 1}` }));
/** A fake server for the chat: each GET answers from the tables; each POST to /messages takes the next reply. */
function server(conversations: Record<string, AssistantMessage[]>, rows: ReturnType<typeof summary>[], replies: (Response | Promise<Response>)[]) {
  const fetcher = vi.fn((url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    if (url === '/api/ai/status') return Promise.resolve(answer({ enabled: true, provider: 'fake', configured: true }));
    if (url === '/api/ai/conversations' && method === 'GET') return Promise.resolve(answer(rows));
    if (url === '/api/ai/conversations' && method === 'POST') return Promise.resolve(answer({ id: 'nueva' }, 201));
    if (url.endsWith('/messages')) return replies.shift() ?? Promise.resolve(answer({ error: { code: 'unexpected' } }, 500));
    const id = decodeURIComponent(url.split('/').pop()!);
    return Promise.resolve(answer({ id, messages: conversations[id] ?? [] }));
  });
  vi.stubGlobal('fetch', fetcher);
  return fetcher;
}
const posts = (fetcher: ReturnType<typeof server>) => fetcher.mock.calls.filter(([url]) => String(url).endsWith('/messages')).map(([, init]) => JSON.parse(String((init as RequestInit).body)).text);
/** jsdom has no layout: each log item counts 100 px and each textarea line 22 px. */
function stubHeights() {
  const own = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollHeight')!;
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { configurable: true, get(this: HTMLElement) {
    if (this.classList.contains('assistant-log')) return this.querySelectorAll('article').length * 100;
    if (this instanceof HTMLTextAreaElement) return this.value.split('\n').length * 22;
    return 0;
  } });
  return () => { delete (HTMLElement.prototype as unknown as Record<string, unknown>).scrollHeight; Object.defineProperty(Element.prototype, 'scrollHeight', own); };
}

it('the_chat_opens_and_stays_at_the_latest_message', async () => {
  const restore = stubHeights();
  let release!: (value: Response) => void;
  const fetcher = server({ c1: thread('Primera', 30), c2: thread('Segunda', 12) }, [summary('c1', 'Primera'), summary('c2', 'Segunda')], [new Promise<Response>(resolve => { release = resolve; })]);
  render(<Assistant />);
  await screen.findByText('Primera');
  const log = screen.getByRole('log', { name: 'Asistente' });
  const last = () => [...log.querySelectorAll('article')].at(-1)!;
  // Opening a conversation of thirty messages shows the latest one.
  fireEvent.click(screen.getByRole('button', { name: /Primera/ }));
  await within(log).findByText('Primera mensaje 30');
  expect(log.querySelectorAll('article')).toHaveLength(30);
  expect(last().textContent).toContain('Primera mensaje 30');
  expect(log.scrollTop).toBe(3000);
  // While the reply is pending, the dots with their hidden text end the log, in view.
  log.scrollTop = 0;
  fireEvent.change(screen.getByLabelText('Tu mensaje'), { target: { value: '¿Cómo voy?' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
  const status = await within(log).findByRole('status');
  expect(last()).toBe(status.closest('article'));
  expect(status.querySelectorAll('[aria-hidden="true"] > span')).toHaveLength(3);
  expect(status.querySelector('.sr-only')!.textContent).toBe('Estoy preparando una respuesta…');
  expect(status.textContent).toBe('Estoy preparando una respuesta…');
  expect(log.scrollTop).toBe(3100);
  // The reply arrives and is scrolled into view; the dots are gone.
  log.scrollTop = 0;
  release(answer({ message: { ...base, id: 'r1', text: 'Vas bien' } }));
  await within(log).findByText('Vas bien');
  await waitFor(() => expect(within(log).queryByRole('status')).toBeNull());
  expect(last().textContent).toContain('Vas bien');
  expect(log.querySelectorAll('article')).toHaveLength(32);
  expect(log.scrollTop).toBe(3200);
  expect(posts(fetcher)).toEqual(['¿Cómo voy?']);
  // Switching conversation opens the other one at its latest message.
  log.scrollTop = 0;
  fireEvent.click(screen.getByRole('button', { name: /Segunda/ }));
  await within(log).findByText('Segunda mensaje 12');
  expect(log.scrollTop).toBe(1200);
  // Back from the mobile list view, the chat is at its end again.
  fireEvent.click(screen.getByRole('button', { name: 'Conversaciones' }));
  log.scrollTop = 0;
  fireEvent.click(screen.getByRole('button', { name: 'Volver' }));
  expect(log.scrollTop).toBe(1200);
  // The log is the one scroller of the chat.
  expect(readCss('app/assistant/assistant.css').rules('.assistant-log', { media: null, match: 'exact' })).toContainEqual(expect.objectContaining({ flex: '1', 'min-height': '0', 'overflow-y': 'auto' }));
  restore();
});

it('enter_sends_and_shift_enter_adds_a_line', async () => {
  const restore = stubHeights();
  let release!: (value: Response) => void;
  const fetcher = server({}, [], [Promise.resolve(answer({ message: { ...base, id: 'r1', text: 'Primera respuesta' } })), Promise.resolve(answer({ message: { ...base, id: 'r2', text: 'Segunda respuesta' } })), new Promise<Response>(resolve => { release = resolve; })]);
  render(<Assistant />);
  const field = await screen.findByLabelText('Tu mensaje') as HTMLTextAreaElement;
  await screen.findByText('Conversaciones');
  // One line to start with; the growing field starts at the composer height and scrolls past 12rem.
  expect(field.getAttribute('rows')).toBe('1');
  expect(field.className).toContain('ui-control--grow');
  expect(readCss('app/ui/ui.css').rules('.ui-textarea .ui-control--grow', { media: null, match: 'exact' })).toContainEqual(expect.objectContaining({ 'min-height': 'var(--control-height-lg)', 'max-height': '12rem', 'overflow-y': 'auto' }));
  // Enter sends.
  fireEvent.change(field, { target: { value: 'Hola' } });
  expect(fireEvent.keyDown(field, { key: 'Enter' })).toBe(false);
  await screen.findByText('Primera respuesta');
  expect(posts(fetcher)).toEqual(['Hola']);
  await waitFor(() => expect(field.value).toBe(''));
  // Shift+Enter keeps the browser's new line and sends nothing; the field grows with the lines.
  fireEvent.change(field, { target: { value: 'línea 1' } });
  expect(fireEvent.keyDown(field, { key: 'Enter', shiftKey: true })).toBe(true);
  fireEvent.change(field, { target: { value: 'línea 1\nlínea 2' } });
  expect(field.value).toBe('línea 1\nlínea 2');
  expect(field.style.height).toBe('44px');
  // Enter that ends an IME composition belongs to the input method.
  expect(fireEvent.keyDown(field, { key: 'Enter', isComposing: true })).toBe(true);
  expect(fireEvent.keyDown(field, { key: 'Enter', keyCode: 229 })).toBe(true);
  expect(posts(fetcher)).toEqual(['Hola']);
  // The next Enter sends both lines; the field shrinks back to one line.
  fireEvent.keyDown(field, { key: 'Enter' });
  await screen.findByText('Segunda respuesta');
  expect(posts(fetcher)).toEqual(['Hola', 'línea 1\nlínea 2']);
  await waitFor(() => expect(field.value).toBe(''));
  expect(field.style.height).toBe('22px');
  // An empty or blank field sends nothing.
  expect(fireEvent.keyDown(field, { key: 'Enter' })).toBe(false);
  fireEvent.change(field, { target: { value: '   ' } });
  fireEvent.keyDown(field, { key: 'Enter' });
  expect(posts(fetcher)).toEqual(['Hola', 'línea 1\nlínea 2']);
  // While a reply is pending, Enter sends nothing more.
  fireEvent.change(field, { target: { value: 'Otra' } });
  fireEvent.keyDown(field, { key: 'Enter' });
  await screen.findByRole('status');
  fireEvent.change(field, { target: { value: 'Otra más' } });
  expect(fireEvent.keyDown(field, { key: 'Enter' })).toBe(false);
  expect(posts(fetcher)).toEqual(['Hola', 'línea 1\nlínea 2', 'Otra']);
  release(answer({ message: { ...base, id: 'r3', text: 'Tercera respuesta' } }));
  await screen.findByText('Tercera respuesta');
  restore();
});

const luminance = (color: string) => { const [r, g, b] = color.match(/\d+(\.\d+)?/g)!.slice(0, 3).map(Number).map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const transparent = (color: string) => !color || color === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(color);
/** The nearest element, from this one up, that paints a background; and the colour the text inherits. */
const backdrop = (element: Element) => { let node: Element | null = element; while (node && transparent(getComputedStyle(node).backgroundColor)) node = node.parentElement; return node; };
const ink = (element: Element) => { let node: Element | null = element; while (node && !getComputedStyle(node).color) node = node.parentElement; return node ? getComputedStyle(node).color : ''; };

it('the_proposal_card_is_legible_in_dark', async () => {
  const style = injectStyles('app/design/tokens.css', 'app/design/scale.css', 'app/ui/ui.css', 'app/assistant/assistant.css');
  const pending: MealAction = { ...proposal, payload: { ...proposal.payload, unmatched: ['Fruta'] } };
  vi.spyOn(assistant, 'getAction').mockResolvedValue(pending);
  for (const theme of ['light', 'dark']) {
    document.documentElement.className = theme;
    render(<ActionCard value={pending} />);
    const card = screen.getByRole('region', { name: 'Acción propuesta' });
    expect(card.className).toContain('ui-card--raised');
    const list = card.querySelector('ul')!;
    const texts: [Element, Element][] = [[within(card).getByText('Propuesta'), card], [within(card).getByRole('heading', { level: 3, name: 'Registrar comida' }), card], [within(list).getByText('Yogur'), list], [within(list).getByText('150 g'), list]];
    for (const [text, behind] of texts) {
      const painted = backdrop(text)!;
      expect(painted, `${theme} ${text.textContent}`).toBe(behind);
      const background = getComputedStyle(painted).backgroundColor;
      expect(transparent(background), `${theme} ${text.textContent}`).toBe(false);
      expect(contrast(ink(text), background), `${theme} ${text.textContent}`).toBeGreaterThanOrEqual(4.5);
    }
    cleanup();
  }
  style.remove();
  document.documentElement.className = '';
});

it('the_discard_dialog_stays_out_of_the_live_log', async () => {
  vi.spyOn(assistant, 'getAction').mockResolvedValue(proposal);
  render(<div role="log" aria-live="polite"><Messages messages={[{ ...base, action: proposal as unknown as Record<string, unknown> }]} /></div>);
  const opener = await screen.findByRole('button', { name: 'Descartar' });
  fireEvent.click(opener);
  const dialog = screen.getByRole('dialog', { name: '¿Descartar esta propuesta?' });
  expect(dialog.closest('[aria-live], [role="log"]')).toBeNull();
  expect(screen.getByRole('log').contains(dialog)).toBe(false);
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(document.activeElement).toBe(opener);
});

it('the_log_is_reachable_from_the_keyboard', async () => {
  server({}, [], []);
  render(<Assistant />);
  await screen.findByText('Conversaciones');
  const log = screen.getByRole('log', { name: 'Asistente' });
  expect(log.tabIndex).toBe(0);
  expect(log.getAttribute('aria-live')).toBe('polite');
  log.focus();
  expect(document.activeElement).toBe(log);
  expect(readCss('app/assistant/assistant.css').rules('.assistant-log:focus-visible', { media: null, match: 'exact' })).toContainEqual(expect.objectContaining({ outline: '2px solid var(--focus-ring)' }));
});
