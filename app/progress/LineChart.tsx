import {formatShort} from './body-format';
import {ChartAxis} from './ChartAxis';
import './training.css';
export type ChartPoint={date:string;value:number};
const W=640,H=220,L=8,R=8,T=12,B=8;
const time=(date:string)=>new Date(date+'T12:00:00Z').getTime();
/** Inline SVG line chart: raw points plus an optional server-computed trend. The text summary and the table live next to it. */
export function LineChart({points,trend,label,describedBy,format,connect}:{points:ChartPoint[];trend?:ChartPoint[]|null;label:string;describedBy:string;format:(value:number)=>string;connect?:boolean}){
 const all=[...points,...(trend||[])];
 const xs=all.map(p=>time(p.date)),ys=all.map(p=>p.value);
 const x0=Math.min(...xs),x1=Math.max(...xs),lo=Math.min(...ys),hi=Math.max(...ys);
 const pad=Math.max((hi-lo)*0.15,0.5),y0=lo-pad,y1=hi+pad;
 const sx=(date:string)=>x1===x0?(L+W-R)/2:L+(time(date)-x0)/(x1-x0)*(W-L-R);
 const sy=(value:number)=>T+(1-(value-y0)/(y1-y0))*(H-T-B);
 const marks=[y1-pad*0.3,(y0+y1)/2,y0+pad*0.3];
 const joined=connect?[...points].sort((a,b)=>time(a.date)-time(b.date)):trend;
 const line=joined&&joined.length>1?joined.map(p=>`${sx(p.date).toFixed(1)},${sy(p.value).toFixed(1)}`).join(' '):null;
 const at=(value:number)=>`${(sy(value)/H*100).toFixed(2)}%`;
 const first=all.reduce((a,p)=>time(p.date)<time(a.date)?p:a).date,last=all.reduce((a,p)=>time(p.date)>time(a.date)?p:a).date;
 return <div className="bar-chart">
  <ChartAxis marks={marks.map(mark=>({text:format(mark),top:at(mark)}))}/>
  <svg className="body-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} aria-describedby={describedBy} preserveAspectRatio="xMidYMid meet">
   {marks.map(mark=><line key={mark} x1={L} x2={W-R} y1={sy(mark)} y2={sy(mark)} className="body-chart-grid"/>)}
   {line&&<polyline points={line} className="body-chart-trend" fill="none"/>}
   {points.map(p=><circle key={p.date} cx={sx(p.date)} cy={sy(p.value)} r={3.5} className="body-chart-point"/>)}
  </svg>
  <div className="bar-chart-dates" aria-hidden="true"><span>{formatShort(first)}</span><span>{formatShort(last)}</span></div>
 </div>;
}
