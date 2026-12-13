"use client";
import {useState} from 'react';
import {Segmented} from '../ui';
import {CardioManualForm} from './CardioManualForm';
import {CardioStopwatch} from './CardioStopwatch';
import './sessions.css';
type Mode = 'cronometro' | 'manual';
const MODES = [{value: 'cronometro', label: 'Cronómetro'}, {value: 'manual', label: 'Manual'}];
// The stopwatch stays mounted while Manual shows, so it keeps its state; it is the focused view only while active (CAR-R07).
export function CardioLogger() {
 const [mode, setMode] = useState<Mode>('cronometro');
 return <div className="sessions cardio-logger">
  <Segmented label="Modo de registro" options={MODES} value={mode} onChange={value => setMode(value as Mode)}/>
  <div hidden={mode !== 'cronometro'}><CardioStopwatch active={mode === 'cronometro'}/></div>
  {mode === 'manual' && <CardioManualForm/>}
 </div>;
}
