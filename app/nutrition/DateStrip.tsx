'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Field, IconFace } from '../ui';
import { shiftDay, stripDays, todayIn } from './date';

/** The days of the strip, the arrows and the date picker; the strip never scrolls sideways. */
export function DateStrip({ selected, zone }: { selected: string; zone: string }) {
  const router = useRouter(), today = todayIn(zone);
  // The strip has its own row below 768 px (full width, so 44 px days never wrap or scroll); the arrows
  // and the picker share the next row. From 768 px the arrows sit beside the strip (nutrition.css).
  return <div className="nutrition-date">
      <Link className="nutrition-date-arrow nutrition-date-previous" href={`/app/nutricion?fecha=${shiftDay(selected, -1)}`} aria-label="Día anterior"><IconFace icon={<ChevronLeft />} /></Link>
      <nav aria-label="Días" className="nutrition-strip">{stripDays(today, selected).map(date => <Link key={date} href={`/app/nutricion?fecha=${date}`} aria-current={date === selected ? 'date' : undefined}><span>{new Intl.DateTimeFormat('es-ES', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`))}</span><strong>{date.slice(8)}</strong></Link>)}</nav>
      <Link className="nutrition-date-arrow nutrition-date-next" href={`/app/nutricion?fecha=${shiftDay(selected, 1)}`} aria-label="Día siguiente"><IconFace icon={<ChevronRight />} /></Link>
    <div className="nutrition-date-picker"><Field type="date" label="Elegir fecha" value={selected} onChange={event => { if (event.target.value) router.push(`/app/nutricion?fecha=${event.target.value}`); }} /></div>
  </div>;
}
