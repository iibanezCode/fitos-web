"use client";
import Link from 'next/link';
import {useState} from 'react';
import {CardioManualForm} from './CardioManualForm';
import {CardioStopwatch} from './CardioStopwatch';
import './sessions.css';
type Mode = 'cronometro' | 'manual';
export function CardioLogger() {
 const [mode, setMode] = useState<Mode>('cronometro');
 return <div className="sessions cardio-logger">
  <p><Link href="/app/entreno">Volver a Entreno</Link></p>
  <div className="cardio-modes" role="group" aria-label="Modo de registro">
   <button type="button" aria-pressed={mode === 'cronometro'} onClick={() => setMode('cronometro')}>Cronómetro</button>
   <button type="button" aria-pressed={mode === 'manual'} onClick={() => setMode('manual')}>Manual</button>
  </div>
  <div hidden={mode !== 'cronometro'}><CardioStopwatch/></div>
  {mode === 'manual' && <CardioManualForm/>}
 </div>;
}
