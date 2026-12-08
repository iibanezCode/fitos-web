import {history} from '../history/api';
export async function hasHistory():Promise<boolean>{return (await history.list()).items.length>0;}
