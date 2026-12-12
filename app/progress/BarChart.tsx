import {formatShort} from './body-format';
export type BarPoint={date:string;value:number};
const W=640,H=220,T=12,B=4;
/** Bar chart from zero: the plot is an inline SVG; the axis and date labels are real-size HTML so they never shrink with it. The text summary and the table live next to it. */
export function BarChart({points,label,describedBy,format}:{points:BarPoint[];label:string;describedBy:string;format:(value:number)=>string}){
 const max=Math.max(...points.map(p=>p.value),1),slot=W/points.length,bar=Math.max(slot*0.6,2);
 const sy=(value:number)=>T+(1-value/max)*(H-T-B),at=(value:number)=>`${(sy(value)/H*100).toFixed(2)}%`;
 return <div className="bar-chart">
  <div className="bar-chart-axis" aria-hidden="true">{[max,max/2,0].map(mark=><span key={mark} style={{top:at(mark)}}>{format(mark)}</span>)}</div>
  <div className="bar-chart-plot">
   <svg className="body-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} aria-describedby={describedBy} preserveAspectRatio="xMidYMid meet">
    {[max,max/2,0].map(mark=><line key={mark} x1={0} x2={W} y1={sy(mark)} y2={sy(mark)} className="body-chart-grid"/>)}
    {points.map((p,i)=><rect key={p.date} x={i*slot+(slot-bar)/2} y={sy(p.value)} width={bar} height={sy(0)-sy(p.value)} className="training-chart-bar"/>)}
   </svg>
   <div className="bar-chart-dates" aria-hidden="true"><span>{formatShort(points[0].date)}</span><span>{formatShort(points[points.length-1].date)}</span></div>
  </div>
 </div>;
}
