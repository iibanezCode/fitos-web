import {SettingsFrame} from './SettingsFrame';
export function DataPrivacy(){return <SettingsFrame title="Datos y privacidad"><div className="account-card">{['Exportar mis datos','Eliminar mi cuenta','Auditoría','Resumen de privacidad'].map(label=><div key={label} className="account-row" aria-disabled="true"><span>{label}</span><span>Todavía no disponible</span></div>)}</div></SettingsFrame>;}
