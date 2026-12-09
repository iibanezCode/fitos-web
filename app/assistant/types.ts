export type AssistantStatus = { enabled: boolean; provider: string | null; configured: boolean };
export type ConversationSummary = { id: string; title: string; last_message_at: string };
export type Fact = { label: string; value: number; unit: string | null };
export type Source = { kind: 'workout'; id: string } | { kind: 'nutrition_day'; date: string };
export type AssistantMessage = {
  id: string; role: 'user' | 'assistant'; text: string;
  range: { from: string; to: string } | null;
  facts: Fact[]; sources: Source[]; refusal: 'medical' | null;
  action: Record<string, unknown> | null;
};
export type Conversation = { id: string; messages: AssistantMessage[] };
export type Degraded = { code: string; message: string };
export type TurnResult = { message: AssistantMessage } | { degraded: Degraded };
