import {OFF_ATTRIBUTION} from '../nutrition/FoodAttribution';
import {Badge,Card} from '../ui';
import {SettingsFrame} from './SettingsFrame';
// The four rows stay plain divs: their label's parent carries aria-disabled (privacy.test, DSN-R04 deviation).
export function DataPrivacy(){return <SettingsFrame title="Datos y privacidad"><Card>{['Exportar mis datos','Eliminar mi cuenta','Auditoría','Resumen de privacidad'].map(label=><div key={label} className="account-row" aria-disabled="true"><span>{label}</span><Badge>Todavía no disponible</Badge></div>)}</Card><Card><div className="account-attribution"><p>{OFF_ATTRIBUTION}</p><p className="account-attribution-links"><a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">Open Food Facts</a><a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer">Licencia ODbL</a></p></div></Card></SettingsFrame>;}
