export function zones():string[]{try{return Intl.supportedValuesOf('timeZone');}catch{return ['Europe/Madrid'];}}
export function browserZone(){try {const zone=Intl.DateTimeFormat().resolvedOptions().timeZone;return zone==='UTC'||zones().includes(zone)?zone:'Europe/Madrid';}catch{return 'Europe/Madrid';}}
