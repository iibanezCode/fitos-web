import React from 'react';
import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import {test,expect,vi,afterEach} from 'vitest';
import {FoodForm} from '../app/nutrition/FoodForm';
import {QuickEntry} from '../app/nutrition/QuickEntry';
import {TargetForm} from '../app/nutrition/TargetForm';
import {QuantityStep} from '../app/nutrition/QuantityStep';
import {EntrySheet} from '../app/nutrition/EntrySheet';
import {RecipeEditor} from '../app/nutrition/RecipeEditor';
import {nutrition} from '../app/nutrition/api';
import {off} from '../app/nutrition/off';
import {OffCopyForm} from '../app/nutrition/OffCopyForm';
import {MeasurementSheet} from '../app/progress/MeasurementSheet';
import {bodyApi} from '../app/progress/body-api';
import {CardioEntryCard} from '../app/sessions/CardioEntry';
import {RecipeLogSheet} from '../app/nutrition/RecipeLogSheet';
import {CardioManualForm} from '../app/sessions/CardioManualForm';
import {SessionLogger} from '../app/sessions/SessionLogger';
import {RoutineEditor} from '../app/routines/RoutineEditor';
import {sessions} from '../app/sessions/api';
import {routines} from '../app/routines/api';
import {WeightField} from '../app/account/WeightField';
vi.mock('next/navigation',()=>({useRouter:()=>({push:vi.fn()})}));
vi.mock('../app/account/ProfileProvider',()=>({useProfile:()=>({profile:{timezone:'Europe/Madrid'}})}));
afterEach(()=>{cleanup();vi.restoreAllMocks();});
const MESSAGE='Escribe un número, por ejemplo 52,5';
const type=(label:string|RegExp,value:string)=>fireEvent.change(screen.getByLabelText(label),{target:{value}});
const input=(label:string|RegExp)=>screen.getByLabelText(label) as HTMLInputElement;
const meals=[{id:'m1',name:'Desayuno',position:1}];
const food={id:'f',name:'Avena',basis:'g' as const,kcal:370,protein:13,carbs:60,fat:7,fiber:null,serving_size:null,source:'manual'};
test('every_decimal_field_takes_a_comma',async()=>{
 // food form: stores 52.5, flags 5,2,1 with the Spanish message
 const create=vi.spyOn(nutrition,'createFood').mockResolvedValue(food as never);
 const done=vi.fn();render(<FoodForm onCreated={done}/>);
 type('Nombre','Avena');type('kcal por 100','52,5');type('Proteína por 100','1');type('Carbohidratos por 100','1');type('Grasa por 100','1');
 fireEvent.click(screen.getByRole('button',{name:'Crear alimento'}));await waitFor(()=>expect(create).toHaveBeenCalled());
 expect(create.mock.calls[0][0]).toMatchObject({kcal:52.5});expect(input('kcal por 100').value).toBe('52,5');
 type('kcal por 100','5,2,1');fireEvent.click(screen.getByRole('button',{name:'Crear alimento'}));
 expect(screen.getAllByRole('alert').some(a=>a.textContent===MESSAGE)).toBe(true);expect(create).toHaveBeenCalledTimes(1);cleanup();
 render(<FoodForm onCreated={done}/>);fireEvent.click(screen.getByRole('button',{name:'Crear alimento'}));expect(screen.getAllByText('Revisa este valor').length).toBe(4);cleanup();
 // quick entry
 const quick=vi.spyOn(nutrition,'createQuick').mockResolvedValue({} as never);
 render(<QuickEntry date="2026-12-11" meals={meals} onSaved={vi.fn()} onFuture={vi.fn()}/>);
 type('kcal','52,5');type('Proteína','1,5');fireEvent.click(screen.getByRole('button',{name:'Registrar entrada rápida'}));await waitFor(()=>expect(quick).toHaveBeenCalled());
 expect(quick.mock.calls[0][0]).toMatchObject({kcal:52.5,protein:1.5});
 type('kcal','5,2,1');fireEvent.click(screen.getByRole('button',{name:'Registrar entrada rápida'}));expect(screen.getAllByRole('alert').some(a=>a.textContent===MESSAGE)).toBe(true);expect(quick).toHaveBeenCalledTimes(1);cleanup();
 // target form
 const saved=vi.fn().mockResolvedValue(undefined);render(<TargetForm target={null} onSaved={saved}/>);
 type('kcal','2100,5');type(/^Proteína/,'150,5');type(/^Carbohidratos/,'200');type(/^Grasa/,'70,25');fireEvent.click(screen.getByRole('button',{name:'Guardar objetivo'}));
 await waitFor(()=>expect(saved).toHaveBeenCalledWith({kcal:2100.5,protein:150.5,carbs:200,fat:70.25}));
 type(/^Proteína/,'5,2,1');fireEvent.click(screen.getByRole('button',{name:'Guardar objetivo'}));expect(screen.getAllByRole('alert').some(a=>a.textContent===MESSAGE)).toBe(true);expect(saved).toHaveBeenCalledTimes(1);cleanup();
 // quantity step and entry sheet
 const entry=vi.spyOn(nutrition,'createEntry').mockResolvedValue({} as never);
 render(<QuantityStep food={food} meals={meals} date="2026-12-11" onSaved={vi.fn()} onFuture={vi.fn()} onReload={vi.fn()}/>);
 type('Cantidad','52,5');fireEvent.click(screen.getByRole('button',{name:'Guardar en el día'}));await waitFor(()=>expect(entry).toHaveBeenCalled());
 expect(entry.mock.calls[0][0]).toMatchObject({quantity:52.5});expect(input('Cantidad').value).toBe('52,5');
 type('Cantidad','5,2,1');expect(screen.getAllByRole('alert').some(a=>a.textContent===MESSAGE)).toBe(true);expect((screen.getByRole('button',{name:'Guardar en el día'}) as HTMLButtonElement).disabled).toBe(true);cleanup();
 const update=vi.spyOn(nutrition,'updateEntry').mockResolvedValue(undefined as never);
 render(<EntrySheet entry={{id:'e',name:'Avena',source:'manual',quantity:33.333,unit:'g',kcal:1,protein:1,carbs:1,fat:1,fiber:null}} mealId="m1" meals={[{meal_id:'m1',name:'Desayuno',entries:[]}]} onClose={vi.fn()} onChanged={vi.fn()} onMissing={vi.fn()}/>);
 expect(input(/Cantidad/).value).toBe('33,333');type(/Cantidad/,'52,5');fireEvent.click(screen.getByRole('button',{name:'Guardar'}));await waitFor(()=>expect(update).toHaveBeenCalledWith('e',{quantity:52.5}));
 type(/Cantidad/,'5,2,1');fireEvent.click(screen.getByRole('button',{name:'Guardar'}));expect(screen.getAllByRole('alert').some(a=>a.textContent===MESSAGE)).toBe(true);expect(update).toHaveBeenCalledTimes(1);cleanup();
 // recipe editor servings and ingredient quantity
 vi.spyOn(nutrition,'foods').mockResolvedValue([food] as never);
 render(<RecipeEditor/>);await screen.findByLabelText(/Raciones/);type('Nombre','Gachas');
 type(/Raciones/,'2,5');expect(input(/Raciones/).value).toBe('2,5');expect(screen.queryAllByRole('alert').some(a=>a.textContent===MESSAGE)).toBe(false);
 type(/Raciones/,'5,2,1');expect(screen.getAllByRole('alert').some(a=>a.textContent===MESSAGE)).toBe(true);expect((screen.getByRole('button',{name:'Continuar'}) as HTMLButtonElement).disabled).toBe(true);type(/Raciones/,'2,5');
 fireEvent.click(screen.getByRole('button',{name:'Continuar'}));fireEvent.click(screen.getByRole('button',{name:'Añadir Avena'}));type('Cantidad de Avena','52,5');
 expect(input('Cantidad de Avena').value).toBe('52,5');expect(screen.getAllByText(/Por ración/).length).toBeGreaterThan(0);cleanup();
 // body weight sheet
 const create2=vi.spyOn(bodyApi,'create').mockResolvedValue(undefined as never);
 render(<MeasurementSheet unit="kg" today="2026-12-11" onClose={vi.fn()} onSaved={vi.fn()} onMissing={vi.fn()}/>);
 type(/^Peso/,'52,5');type(/^Cintura/,'70,5');fireEvent.click(screen.getByRole('button',{name:'Guardar'}));await waitFor(()=>expect(create2).toHaveBeenCalled());expect(create2.mock.calls[0][0]).toMatchObject({weight_kg:52.5,waist_cm:70.5});
 cleanup();render(<MeasurementSheet unit="kg" today="2026-12-11" initial={{id:'m',date:'2026-12-10',weight_kg:52.5,waist_cm:70.5,note:null} as never} onClose={vi.fn()} onSaved={vi.fn()} onMissing={vi.fn()}/>);expect(input(/^Peso/).value).toBe('52,5');expect(input(/^Cintura/).value).toBe('70,5');cleanup();render(<MeasurementSheet unit="kg" today="2026-12-11" onClose={vi.fn()} onSaved={vi.fn()} onMissing={vi.fn()}/>);
 type(/^Peso/,'5,2,1');fireEvent.click(screen.getByRole('button',{name:'Guardar'}));expect(await screen.findByText('Escribe un número')).toBeTruthy();cleanup();
 // account weight field and cardio distance
 const change=vi.fn();render(<WeightField value={0} unit="kg" onChange={change}/>);type('Peso (kg)','52,5');expect(change).toHaveBeenLastCalledWith(52.5);expect(input('Peso (kg)').value).toBe('52,5');cleanup();
 const edit=vi.fn();render(<CardioEntryCard entry={{exercise_id:'c',name:'Correr',duration_s:null,running_since:null,distance_km:null,avg_hr:null,notes:null} as never} syncedAt={0} now={0} disabled={false} onTimer={vi.fn()} onEdit={edit}/>);
 type('Distancia (km)','5,2');expect(edit).toHaveBeenLastCalledWith({distance_km:5.2});expect(input('Distancia (km)').value).toBe('5,2');
 type('Distancia (km)','5,2,1');expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);
 cleanup();
 // training logger weight, cardio manual form, routine distance and the Open Food Facts copy
 vi.spyOn(sessions,'draft').mockResolvedValue({version:1,started_at:'2026-12-01T10:00:00Z',routine_name:'Fuerza',exercises:[{exercise_id:'a',name:'Press',sets:[{weight_kg:null,reps:8,completed:false}]}]} as never);
 vi.spyOn(sessions,'lastTime').mockResolvedValue(null);const autosave=vi.spyOn(sessions,'save').mockImplementation(async(v,exercises)=>({version:v+1,started_at:'2026-12-01T10:00:00Z',exercises} as never));
 render(<SessionLogger/>);await screen.findByLabelText('Peso, kg');type('Peso, kg','52,5');await waitFor(()=>expect(autosave.mock.lastCall?.[1][0].sets[0].weight_kg).toBe(52.5));expect(input('Peso, kg').value).toBe('52,5');
 type('Peso, kg','5,2,1');expect(screen.getAllByRole('alert').some(a=>a.textContent===MESSAGE)).toBe(true);expect(screen.getByLabelText('Repeticiones').getAttribute('inputmode')).toBe('numeric');expect(screen.getByLabelText('Repeticiones').getAttribute('type')).toBe('text');cleanup();
 vi.spyOn(routines,'exercises').mockResolvedValue([{id:'run',name:'Correr',kind:'cardio'}] as never);const logCardio=vi.spyOn(sessions,'logCardio').mockResolvedValue({session:{id:'s1'},summary:{kind:'cardio',duration_s:1800,distance_km:5.2,entries:1,pace_s_per_km:346}} as never);
 render(<CardioManualForm/>);await screen.findByRole('option',{name:'Correr'});type('Duración, horas','0');type('Duración, minutos','30');type('Distancia (km)','5,2');fireEvent.click(screen.getByRole('button',{name:'Guardar cardio'}));await waitFor(()=>expect(logCardio).toHaveBeenCalled());
 expect(logCardio.mock.calls[0][0].entries[0]).toMatchObject({distance_km:5.2});cleanup();
 render(<CardioManualForm/>);await screen.findByRole('option',{name:'Correr'});type('Duración, horas','0');type('Duración, minutos','30');type('Distancia (km)','1.234,5');fireEvent.click(screen.getByRole('button',{name:'Guardar cardio'}));expect(await screen.findByText(/La distancia debe estar entre/)).toBeTruthy();expect(logCardio).toHaveBeenCalledTimes(1);
 type('Distancia (km)','5,2,1');fireEvent.click(screen.getByRole('button',{name:'Guardar cardio'}));expect(screen.getByText(/La distancia debe estar entre/)).toBeTruthy();expect(logCardio).toHaveBeenCalledTimes(1);cleanup();
 render(<RoutineEditor/>);fireEvent.click(screen.getByRole('radio',{name:'Cardio'}));type('Nombre de la rutina','Rodaje');fireEvent.click(screen.getByRole('button',{name:'Añadir ejercicio de cardio'}));fireEvent.click(await screen.findByRole('button',{name:'Correr'}));
 type('Distancia objetivo (km)','5,2');expect(screen.queryByText(/La distancia debe estar entre/)).toBeNull();type('Distancia objetivo (km)','5,2,1');expect(screen.getByText(/La distancia debe estar entre/)).toBeTruthy();cleanup();
 const saveCopy=vi.spyOn(off,'saveCopy').mockResolvedValue({id:'f1'} as never);
 const offProduct={code:'1',name:'Avena',brand:null,basis:'g',kcal:372,protein:6.34,carbs:58.7,fat:7,fiber:null,serving_size:null,complete:true,missing:[],coherence_warning:false,source_url:'',attribution:'',saved_food_id:null} as never;
 render(<OffCopyForm product={offProduct} onSaved={vi.fn()} onExists={vi.fn()} onBack={vi.fn()}/>);type(/Grasa por 100/,'7,5');fireEvent.click(screen.getByRole('button',{name:'Guardar copia'}));await waitFor(()=>expect(saveCopy).toHaveBeenCalled());
 expect(saveCopy.mock.calls[0][1]).toEqual({protein:6.3,fat:7.5});type(/Proteína por 100/,'5,2,1');fireEvent.click(screen.getByRole('button',{name:'Guardar copia'}));expect(screen.getAllByRole('alert').some(a=>a.textContent===MESSAGE)).toBe(true);expect(saveCopy).toHaveBeenCalledTimes(1);cleanup();
 // recipe ingredient quantity
 vi.spyOn(nutrition,'foods').mockResolvedValue([food] as never);render(<RecipeEditor/>);await screen.findByLabelText(/Raciones/);type('Nombre','Gachas');fireEvent.click(screen.getByRole('button',{name:'Continuar'}));fireEvent.click(screen.getByRole('button',{name:'Añadir Avena'}));type('Cantidad de Avena','5,2,1');expect(screen.getAllByRole('alert').some(a=>a.textContent===MESSAGE)).toBe(true);expect((screen.getByRole('button',{name:'Continuar'}) as HTMLButtonElement).disabled).toBe(true);
});

test('stored_decimals_survive_an_unedited_save',async()=>{
 const saved=vi.fn().mockResolvedValue(undefined);
 render(<TargetForm target={{id:'t',source:'manual',effective_from:'2026-12-01',effective_to:null,coherence_warning:false,kcal:2000,protein:33.333,carbs:200,fat:70,fiber:null} as never} onSaved={saved}/>);
 expect(input(/^Proteína/).value).toBe('33,333');fireEvent.click(screen.getByRole('button',{name:'Guardar objetivo'}));
 await waitFor(()=>expect(saved).toHaveBeenCalledWith({kcal:2000,protein:33.333,carbs:200,fat:70}));cleanup();
 vi.spyOn(nutrition,'foods').mockResolvedValue([food] as never);
 vi.spyOn(nutrition,'recipe').mockResolvedValue({id:'r',name:'Gachas',servings:33.333,ingredients:[{food_id:'f',quantity:33.333,unit:'g'}]} as never);
 render(<RecipeEditor recipeId="r"/>);await screen.findByLabelText(/Raciones/);expect(input(/Raciones/).value).toBe('33,333');fireEvent.click(screen.getByRole('button',{name:'Continuar'}));await screen.findByLabelText('Cantidad de Avena');expect(input('Cantidad de Avena').value).toBe('33,333');cleanup();
 const update=vi.spyOn(nutrition,'updateEntry').mockResolvedValue(undefined as never);const close=vi.fn();
 render(<EntrySheet entry={{id:'e',name:'Avena',source:'manual',quantity:33.333,unit:'g',kcal:1,protein:1,carbs:1,fat:1,fiber:null}} mealId="m1" meals={[{meal_id:'m1',name:'Desayuno',entries:[]}]} onClose={close} onChanged={vi.fn()} onMissing={vi.fn()}/>);
 fireEvent.click(screen.getByRole('button',{name:'Guardar'}));expect(update).not.toHaveBeenCalled();expect(close).toHaveBeenCalled();
});
test('recipe_servings_take_a_comma_in_the_log_sheet',async()=>{
 vi.spyOn(nutrition,'meals').mockResolvedValue(meals as never);
 const log=vi.spyOn(nutrition,'logRecipe').mockResolvedValue(undefined as never);
 const recipe={id:'r',name:'Gachas',servings:2,per_serving:{kcal:100,protein:5,carbs:10,fat:2,fiber:null,fiber_partial:false}} as never;
 render(<RecipeLogSheet recipe={recipe} onClose={vi.fn()}/>);await screen.findByLabelText(/Raciones/);
 type(/Raciones/,'1,5');fireEvent.click(screen.getByRole('button',{name:'Guardar en el día'}));await waitFor(()=>expect(log).toHaveBeenCalled());
 expect(log.mock.calls[0][0]).toMatchObject({servings:1.5});
 type(/Raciones/,'5,2,1');expect(screen.getAllByRole('alert').some(a=>a.textContent===MESSAGE)).toBe(true);expect((screen.getByRole('button',{name:'Guardar en el día'}) as HTMLButtonElement).disabled).toBe(true);
});
