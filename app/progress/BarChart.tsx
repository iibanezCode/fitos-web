import {formatShort} from './body-format';
export type BarPoint={date:string;value:number};
const W=640,H=220,L=52,R=12,T=12,B=28;
/** Inline SVG bar chart from zero; the text summary and the table live next to it. */
export function BarChart({points,label,describedBy,format}:{points:BarPoint[];label:string;describedBy:string;format:(value:number)=>string}){
 const max=Math.max(...points.map(p=>p.value),1),slot=(W-L-R)/points.length,bar=Math.max(slot*0.6,2);
 const sy=(value:number)=>T+(1-value/max)*(H-T-B);
 return <svg className="body-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} aria-describedby={describedBy} preserveAspectRatio="xMidYMid meet">
  {[max,max/2].map(mark=><g key={mark}><line x1={L} x2={W-R} y1={sy(mark)} y2={sy(mark)} className="body-chart-grid"/><text x={L-6} y={sy(mark)+4} textAnchor="end" className="body-chart-label">{format(mark)}</text></g>)}
  <line x1={L} x2={W-R} y1={sy(0)} y2={sy(0)} className="body-chart-grid"/><text x={L-6} y={sy(0)+4} textAnchor="end" className="body-chart-label">{format(0)}</text>
  {points.map((p,i)=><rect key={p.date} x={L+i*slot+(slot-bar)/2} y={sy(p.value)} width={bar} height={sy(0)-sy(p.value)} className="training-chart-bar"/>)}
  <text x={L} y={H-8} className="body-chart-label">{formatShort(points[0].date)}</text>
  <text x={W-R} y={H-8} textAnchor="end" className="body-chart-label">{formatShort(points[points.length-1].date)}</text>
 </svg>;
}
