export type Measurement={id:string;date:string;weight_kg:number;waist_cm:number|null;note:string|null};
export type MeasurementInput={date:string;weight_kg:number;waist_cm:number|null;note:string|null};
/** The member's weight goal as the server computes it (progress-api «Weight goal»); remaining and progress are null without any measurement. */
export type WeightGoal={weight_kg:number;start_kg:number;set_on:string;remaining_kg:number|null;progress:number|null;reached:boolean};
/** The answer of PUT /body/goal. */
export type GoalSet={weight_kg:number;start_kg:number;set_on:string};
export type BodySummary={from:string;to:string;count:number;latest:{date:string;weight_kg:number;waist_cm:number|null}|null;change_kg:number|null;trend:{date:string;weight_kg:number}[]|null;trend_window_days:7|14|null;waist_chart:boolean;delta_14d_kg:number|null;goal?:WeightGoal|null};
export type FieldIssue={field:string;code:'required'|'range'|'decimals'|'too_long'|'future_date'};
