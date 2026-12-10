export type ProgressSegment='cuerpo'|'entreno';
export function resolveSegment(value:string|string[]|undefined):ProgressSegment{return value==='entreno'?'entreno':'cuerpo';}
