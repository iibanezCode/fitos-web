export type Measurement={id:string;date:string;weight_kg:number;waist_cm:number|null;note:string|null};
export type MeasurementInput={date:string;weight_kg:number;waist_cm:number|null;note:string|null};
export type BodySummary={from:string;to:string;count:number;latest:{date:string;weight_kg:number;waist_cm:number|null}|null;change_kg:number|null;trend:{date:string;weight_kg:number}[]|null;trend_window_days:7|14|null;waist_chart:boolean;delta_14d_kg:number|null};
export type FieldIssue={field:string;code:'required'|'range'|'decimals'|'too_long'|'future_date'};
