import Link from 'next/link';
import type {ProgressSegment} from './segment';
export function ProgressSegments({segment}:{segment:ProgressSegment}){
 return <nav aria-label="Secciones de Progreso" className="segmented-control progress-segments">
  <Link href="/app/progreso?segmento=cuerpo" aria-current={segment==='cuerpo'?'page':undefined}>Cuerpo</Link>
  <Link href="/app/progreso?segmento=entreno" aria-current={segment==='entreno'?'page':undefined}>Entreno</Link>
 </nav>;
}
