export type AxisMark={text:string;top:string};
/** Axis labels as real-size HTML. The hidden in-flow sizer holds every label so the max-content column is as wide as the widest one and no label can start left of its chart. */
export function ChartAxis({marks}:{marks:AxisMark[]}){
 return <div className="bar-chart-axis" aria-hidden="true">{marks.map(m=><span key={m.text+m.top} style={{top:m.top}}>{m.text}</span>)}<i className="bar-chart-axis-size">{marks.map(m=><b key={m.text+m.top}>{m.text}</b>)}</i></div>;
}
