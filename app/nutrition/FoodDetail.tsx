'use client';
import { ChevronLeft } from 'lucide-react';
import { Button, Card } from '../ui';
import { FoodAttribution, offUrl } from './FoodAttribution';
import { fiber, kcal, macro } from './format';
import { servingText } from './off';
import type { Food } from './types';

export function FoodDetail({ food, onBack, onChoose }: { food: Food; onBack: () => void; onChoose: (food: Food) => void }) {
  const base = food.basis;
  return <Card as="section" aria-label="Detalle del alimento">
    <div className="nutrition-detail-back"><Button variant="tertiary" icon={<ChevronLeft />} onClick={onBack}>Volver</Button></div>
    <h2>{food.name}</h2>{food.brand && <p className="nutrition-muted">{food.brand}</p>}
    <dl className="nutrition-values"><dt>Energía por 100 {base}</dt><dd>{kcal(food.kcal)} kcal</dd><dt>Proteína por 100 {base}</dt><dd>{macro(food.protein)} g</dd><dt>Carbohidratos por 100 {base}</dt><dd>{macro(food.carbs)} g</dd><dt>Grasa por 100 {base}</dt><dd>{macro(food.fat)} g</dd><dt>Fibra por 100 {base}</dt><dd>{food.fiber === null ? 'Sin dato' : fiber(food.fiber)}</dd>{food.serving_size !== null && <><dt>Ración</dt><dd>{servingText(food.serving_size)} {base}</dd></>}</dl>
    {food.source === 'off' && <FoodAttribution href={offUrl(food.barcode)} />}
    <div className="nutrition-food-actions"><Button variant="primary" onClick={() => onChoose(food)}>Elegir alimento</Button></div>
  </Card>;
}
