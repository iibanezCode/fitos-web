export type AssistantStatus = { enabled: boolean; provider: string | null; configured: boolean };
export type ConversationSummary = { id: string; title: string; last_message_at: string };
export type Fact = { label: string; value: number; unit: string | null };
export type Source = { kind: 'workout'; id: string } | { kind: 'nutrition_day'; date: string };
export type ActionStatus = 'pending' | 'accepted' | 'discarded';
export type MealAction = { id: string; type: 'log_meal'; status: ActionStatus; payload: { date: string; meal_id: string; entries: { food_id: string; name: string; quantity: number; unit: 'g' | 'ml' | 'serving'; kcal: number; protein: number; carbs: number; fat: number; fiber: number | null }[]; unmatched: string[] } };
export type RoutineAction = { id: string; type: 'create_routine'; status: ActionStatus; payload: { name: string; exercises: { exercise_id: string; name: string; sets: number; reps: number }[]; rejected: string[] } };
export type AssistantAction = MealAction | RoutineAction;
export type AssistantMessage = {
  id: string; role: 'user' | 'assistant'; text: string;
  range: { from: string; to: string } | null;
  facts: Fact[]; sources: Source[]; refusal: 'medical' | null;
  action: Record<string, unknown> | null;
};
export type Conversation = { id: string; messages: AssistantMessage[] };
export type Degraded = { code: string; message: string };
export type TurnResult = { message: AssistantMessage } | { degraded: Degraded };
