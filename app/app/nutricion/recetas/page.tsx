import { PageHeader } from '../../../ui';
import {NutritionSegments} from '../../../nutrition/NutritionSegments';
import {RecipeList} from '../../../nutrition/RecipeList';

export default function RecetasPage(){
 return <><PageHeader title="Nutrición" /><NutritionSegments segment="recetas"/><RecipeList/></>;
}
