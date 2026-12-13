import { PageHeader } from '../../../../ui';
import {NutritionSegments} from '../../../../nutrition/NutritionSegments';
import {RecipeEditor} from '../../../../nutrition/RecipeEditor';

export default function NuevaRecetaPage(){
 return <><PageHeader title="Nutrición" /><NutritionSegments segment="recetas"/><RecipeEditor/></>;
}
