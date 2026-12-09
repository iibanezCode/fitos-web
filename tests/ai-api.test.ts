import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { assistant, AssistantError } from '../app/assistant/api';

const response = (body: unknown, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;
const goodMessage = { id: 'm1', role: 'assistant', text: 'Hola', range: null, facts: [], sources: [], refusal: null, action: null };
describe('assistant API', () => {
  it('the_vendored_contract_matches_its_lock_entry', () => {
    const body = readFileSync('contracts/ai-api.md');
    expect(createHash('sha256').update(body).digest('hex')).toBe('d0273d4ab3602987db491aceca6b7e28519115541504aa2e97dfc9ee5d69a8f5');
    expect(readFileSync('contracts.lock', 'utf8')).toContain('revision: 19c3d8847268b7c7b061ee58b07c51a39e4775cf');
  });
  it('the_assistant_client_sends_csrf_and_maps_the_contract_failures', async () => {
    document.cookie = 'fitos_csrf=abc123';
    const fetcher = vi.fn().mockResolvedValueOnce(response({ message: goodMessage })).mockResolvedValueOnce(response({ degraded: { code: 'provider_unavailable', message: 'No disponible' } })).mockResolvedValueOnce({ ok: true, status: 204 }).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(response({ message: { ...goodMessage, refusal: 'unknown' } })).mockResolvedValueOnce(response({ message: { ...goodMessage, facts: [{ label: 'x', value: '1', unit: null }] } })).mockResolvedValueOnce(response({ degraded: { message: 'x' } }));
    vi.stubGlobal('fetch', fetcher);
    expect(await assistant.send('c1', ' Hola ')).toEqual({ message: goodMessage });
    expect(fetcher.mock.calls[0][0]).toBe('/api/ai/conversations/c1/messages');
    expect(fetcher.mock.calls[0][1]).toMatchObject({ method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'X-CSRF-Token': 'abc123' }, body: JSON.stringify({ text: 'Hola' }) });
    expect(await assistant.send('c1', 'x')).toEqual({ degraded: { code: 'provider_unavailable', message: 'No disponible' } });
    expect(await assistant.deleteConversation('c1')).toBeUndefined();
    await expect(assistant.status()).rejects.toMatchObject({ code: 'network_error' });
    for (let i = 0; i < 3; i++) await expect(assistant.send('c1', 'x')).rejects.toMatchObject({ code: 'unexpected_error' });
    vi.unstubAllGlobals();
  });
  it('every_route_except_status_maps_403_assistant_disabled', async () => {
    const denied = response({ error: { code: 'assistant_disabled' } }, 403);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(denied));
    const calls = [assistant.conversations(), assistant.createConversation(), assistant.conversation('c1'), assistant.deleteConversation('c1'), assistant.send('c1', 'hola')];
    for (const call of calls) await expect(call).rejects.toMatchObject({ code: 'assistant_disabled', status: 403 });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response({ enabled: false, provider: null, configured: false })));
    expect(await assistant.status()).toMatchObject({ enabled: false });
    vi.unstubAllGlobals();
  });
});
