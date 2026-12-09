import type { AssistantMessage } from './types';
import { formatDate, formatFigure, formatRange } from './format';

export function Messages({ messages }: { messages: AssistantMessage[] }) {
  return <div className="assistant-messages" aria-live="polite">{messages.map(item => <article key={item.id} className={'assistant-message ' + item.role}>
    <p className="assistant-speaker">{item.role === 'user' ? 'Tú' : 'Asistente'}</p>
    <p className="assistant-message-text">{item.text}</p>
    {item.refusal !== 'medical' && <>
      {item.range && <p className="assistant-range">{formatRange(item.range)}</p>}
      {item.facts.length > 0 && <div className="assistant-facts"><p>Calculado por el servidor</p><dl>{item.facts.map((fact, i) => <div key={i}><dt>{fact.label}</dt><dd>{formatFigure(fact.value, fact.unit)}</dd></div>)}</dl></div>}
      {item.sources.length > 0 && <div className="assistant-sources" aria-label="Fuentes">{item.sources.map((source, i) => <span key={source.kind + ':' + ('id' in source ? source.id : source.date) + ':' + i}>{source.kind === 'workout' ? 'Entreno' : `Nutrición · ${formatDate(source.date)}`}</span>)}</div>}
    </>}
  </article>)}</div>;
}
