'use client';
import { Utensils } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button, ButtonLink, Callout, Card, Skeleton, EmptyState} from '../ui';
import { nutrition, NutritionError, nutritionMessage } from './api';
import { kcal, macro } from './format';
import type { RecipeSummary } from './types';
import './nutrition.css';

type State = { recipes: RecipeSummary[] | null; error: unknown; loading: boolean };

export function RecipeList() {
  const [state, setState] = useState<State>({ recipes: null, error: null, loading: true }), [attempt, setAttempt] = useState(0);
  useEffect(() => { let active = true; setState({ recipes: null, error: null, loading: true }); nutrition.recipes().then(recipes => { if (active) setState({ recipes, error: null, loading: false }); }, error => { if (active) setState({ recipes: null, error, loading: false }); }); return () => { active = false; }; }, [attempt]);
  const unauthorized = state.error instanceof NutritionError && state.error.status === 401;
  return <section className="nutrition-recipes" aria-label="Recetas">
    <header className="nutrition-recipes-header"><h2>Recetas</h2>{state.recipes && state.recipes.length > 0 && <ButtonLink variant="primary" href="/app/nutricion/recetas/nueva">Crear receta</ButtonLink>}</header>
    {state.loading ? <Skeleton variant="list" label="Cargando recetas…"/>
      : state.error ? <Callout tone="error" alert title={nutritionMessage(state.error)} actions={unauthorized ? <ButtonLink href="/login">Iniciar sesión</ButtonLink> : <Button onClick={() => setAttempt(value => value + 1)}>Volver a cargar</Button>} />
        : state.recipes && state.recipes.length === 0 ? <Card><EmptyState icon={Utensils} title="Aún no hay recetas" action={<ButtonLink variant="primary" href="/app/nutricion/recetas/nueva">Crear receta</ButtonLink>} /></Card>
          : <div className="nutrition-recipe-list"><Card as="ul">{state.recipes?.map(recipe => <li key={recipe.id}><div><Link href={`/app/nutricion/recetas/${recipe.id}`}><strong>{recipe.name}</strong></Link><span className="nutrition-muted">{macro(recipe.servings)} raciones · {recipe.ingredient_count} {recipe.ingredient_count === 1 ? 'ingrediente' : 'ingredientes'}</span></div><span className="nutrition-recipe-kcal">{kcal(recipe.per_serving.kcal)} kcal / ración</span></li>)}</Card></div>}
  </section>;
}
