import {Segmented} from '../ui';
import type {ProgressSegment} from './segment';
import './progress.css';

const SEGMENTS = [
  {value: 'cuerpo', label: 'Cuerpo', href: '/app/progreso?segmento=cuerpo'},
  {value: 'entreno', label: 'Entreno', href: '/app/progreso?segmento=entreno'},
];

/** Cuerpo and Entreno under the page title: the screen's one segmented control (links). */
export function ProgressSegments({segment}: {segment: ProgressSegment}) {
  return <div className="progress-segments"><Segmented label="Secciones de Progreso" options={SEGMENTS} value={segment} /></div>;
}
