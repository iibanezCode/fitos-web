'use client';
import { useEffect, useRef, useState } from 'react';
import { Button, Callout, Card, Chip, Badge, Field, ListRow } from '../ui';
import { kcal } from './format';
import { cleanCode, off, OffError, servingText, validCode } from './off';
import type { OffProduct } from './off';
import { ScanSheet } from './ScanSheet';
import type { ScanError } from './ScanSheet';
import { scanReasons, scanSupport } from './scan';
import type { ScanSupport } from './scan';

type Last = { kind: 'search'; q: string; page: number } | { kind: 'code'; code: string; open?: boolean };
type Problem = { kind: 'unavailable'; wait: number } | { kind: 'error' } | { kind: 'not_found'; code: string };
const names = { kcal: 'kcal', protein: 'proteína', carbs: 'carbohidratos', fat: 'grasa' };

function Row({ product, onOpen }: { product: OffProduct; onOpen: (product: OffProduct) => void }) {
  return <ListRow title={<strong>{product.name}</strong>} detail={<span className="nutrition-off-row">
    {product.brand && <span>{product.brand}</span>}
    <span>{product.kcal === null ? 'Sin kcal' : `${kcal(product.kcal)} kcal por 100 ${product.basis}`}</span>
    {product.serving_size !== null && <span>Ración {servingText(product.serving_size)} {product.basis}</span>}
    <Chip>Open Food Facts</Chip>
    {!product.complete && <Badge tone="caution">Datos incompletos: falta {product.missing.map(key => names[key]).join(', ')}</Badge>}
  </span>} action={<Button onClick={() => onOpen(product)} aria-label={`Ver producto ${product.name}`}>Ver producto</Button>} />;
}

export function OffSearch({ onOpen, onManual }: { onOpen: (product: OffProduct) => void; onManual: () => void }) {
  const [q, setQ] = useState(''), [code, setCode] = useState(''), [items, setItems] = useState<OffProduct[]>([]), [page, setPage] = useState(0), [hasMore, setHasMore] = useState(false), [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(false), [problem, setProblem] = useState<Problem | null>(null), [searchError, setSearchError] = useState(''), [codeError, setCodeError] = useState(''), [shown, setShown] = useState<'none' | 'search' | 'code'>('none'), [last, setLast] = useState<Last | null>(null);
  const token = useRef(0);
  const [support, setSupport] = useState<ScanSupport | null>(null), [scanning, setScanning] = useState(false), [scanNote, setScanNote] = useState('');
  useEffect(() => { let alive = true; void scanSupport().then(result => { if (alive) setSupport(result); }); return () => { alive = false; }; }, []);
  useEffect(() => { if (problem?.kind !== 'unavailable' || problem.wait <= 0) return; const timer = setTimeout(() => setProblem(old => old && old.kind === 'unavailable' ? { kind: 'unavailable', wait: Math.max(0, old.wait - 1) } : old), 1000); return () => clearTimeout(timer); }, [problem]);
  function fail(cause: unknown, request: Last) {
    if (cause instanceof OffError && cause.status === 404 && cause.code === 'product_not_found' && request.kind === 'code') setProblem({ kind: 'not_found', code: request.code });
    else if (cause instanceof OffError && cause.status === 503 && cause.code === 'off_unavailable') setProblem({ kind: 'unavailable', wait: cause.retryAfter || 1 });
    else setProblem({ kind: 'error' });
  }
  async function run(request: Last) {
    const mine = ++token.current; setLast(request); setLoading(true); setProblem(null); setSearchError(''); setCodeError('');
    try {
      if (request.kind === 'search') {
        const result = await off.search(request.q, request.page); if (mine !== token.current) return;
        setShown('search'); setItems(old => request.page === 1 ? result.items : [...old, ...result.items]); setPage(result.page); setHasMore(result.has_more); setTotal(result.total);
      } else {
        const product = await off.product(request.code); if (mine !== token.current) return;
        setShown('code'); setItems([product]); setPage(1); setHasMore(false); setTotal(1); if (request.open) onOpen(product);
      }
    } catch (cause) { if (mine !== token.current) return; if (request.kind === 'code' || request.page === 1) { setItems([]); setHasMore(false); setTotal(null); setShown(request.kind === 'code' ? 'code' : 'search'); } fail(cause, request); }
    finally { if (mine === token.current) setLoading(false); }
  }
  function submitSearch(event: React.FormEvent) { event.preventDefault(); const text = q.trim(); setCodeError(''); if (text.length < 2 || text.length > 100) { setSearchError('Escribe entre 2 y 100 caracteres'); return; } void run({ kind: 'search', q: text, page: 1 }); }
  function submitCode(event: React.FormEvent) { event.preventDefault(); const clean = cleanCode(code); setSearchError(''); if (!validCode(clean)) { setCodeError('Escribe 8, 12, 13 o 14 dígitos'); return; } void run({ kind: 'code', code: clean }); }
  function scanned(digits: string) { setScanning(false); setScanNote(''); setCode(digits); void run({ kind: 'code', code: digits, open: true }); }
  function typedInSheet(clean: string) { setScanning(false); setScanNote(''); setCode(clean); void run({ kind: 'code', code: clean }); }
  // The sheet shows the failure itself (OFF-R10); the screen keeps the reason for when it is closed.
  function cameraFailed(kind: ScanError) { setScanNote(scanReasons[kind]); }
  const waiting = problem?.kind === 'unavailable' && problem.wait > 0;
  return <div className="nutrition-off">
    <form onSubmit={submitSearch} className="nutrition-off-form"><Field type="search" label="Buscar por nombre o marca" value={q} onChange={event => setQ(event.target.value)} placeholder="Avena, marca…" error={searchError || undefined} /><Button type="submit" variant="primary" disabled={loading}>Buscar</Button></form>
    <form onSubmit={submitCode} className="nutrition-off-form"><Field label="Código de barras" inputMode="numeric" value={code} onChange={event => setCode(event.target.value)} placeholder="8410000001013" error={codeError || undefined} /><Button type="submit" disabled={loading}>Buscar código</Button>{support?.ok && <Button disabled={loading} onClick={() => { setScanNote(''); setScanning(true); }}>Escanear código</Button>}</form>
    {support && !support.ok && <p role="status" className="nutrition-muted">{support.reason}</p>}
    {scanNote && !scanning && <div role="status"><Callout tone="caution" title={scanNote} /></div>}
    {scanning && <ScanSheet onCode={scanned} onTyped={typedInSheet} onError={cameraFailed} onClose={() => setScanning(false)} />}
    {loading && <p role="status">Buscando en Open Food Facts…</p>}
    {problem?.kind === 'unavailable' && <Callout tone="error" alert title="Open Food Facts no está disponible ahora. Tus alimentos siguen funcionando." actions={<Button disabled={waiting || loading} onClick={() => last && void run(last)}>Reintentar</Button>}>{waiting && <p role="status">Puedes reintentar en {problem.wait} s</p>}</Callout>}
    {problem?.kind === 'error' && <Callout tone="error" alert title="No se ha podido consultar Open Food Facts. Inténtalo de nuevo." actions={<Button disabled={loading} onClick={() => last && void run(last)}>Reintentar</Button>} />}
    {problem?.kind === 'not_found' && <Callout tone="error" alert title="No hemos encontrado ese código" actions={<Button onClick={onManual}>Crear alimento manual</Button>}><p>Código {problem.code}</p></Callout>}
    {!loading && !problem && shown === 'search' && items.length === 0 && total === 0 && <Card><p className="nutrition-empty-text">Sin resultados</p><p className="nutrition-muted">Revisa la ortografía, prueba con el código de barras o crea un alimento manual.</p></Card>}
    {items.length > 0 && <Card as="ul">{items.map((product, index) => <Row key={`${product.code}-${index}`} product={product} onOpen={onOpen} />)}</Card>}
    {shown === 'search' && hasMore && !loading && <Button onClick={() => last && void run({ kind: 'search', q: last.kind === 'search' ? last.q : '', page: page + 1 })}>Ver más</Button>}
  </div>;
}
