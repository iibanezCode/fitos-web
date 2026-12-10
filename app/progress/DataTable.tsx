export function DataTable({caption,head,rows}:{caption:string;head:string[];rows:string[][]}){
 return <details className="body-data"><summary>Ver datos</summary><table><caption>{caption}</caption><thead><tr>{head.map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j} data-label={head[j]}>{cell}</td>)}</tr>)}</tbody></table></details>;
}
