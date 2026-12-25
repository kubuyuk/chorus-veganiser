// Text-only demo, no network: scans the final ingredient names of an example recipe for the allergens you choose.
//   node demo/scan.mjs pad-thai peanut sesame
//   node demo/scan.mjs menemen milk egg
//   node demo/scan.mjs mercimek treeNut --other "kereviz"
import { readFileSync, readdirSync } from 'node:fs';
import { checkRecipe, parseNeeds, ALLERGENS } from '../src/index.js';

const args = process.argv.slice(2);
const oi = args.indexOf('--other');
const other = oi >= 0 ? args.splice(oi, 2)[1] : '';
const [name, ...chosen] = args;
const examples = readdirSync(new URL('../examples/', import.meta.url), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
if (!name || !examples.includes(name)) {
  console.log(`usage: node demo/scan.mjs <${examples.join('|')}> [${ALLERGENS.join('|')}]... [--other "words"]`);
  process.exit(1);
}
const needs = parseNeeds(Object.fromEntries(chosen.map((a) => [a, 'allergy'])), other);
if (!needs) { console.log('Unknown allergen or bad text.'); process.exit(1); }
const recipe = JSON.parse(readFileSync(new URL(`../examples/${name}/veganised.json`, import.meta.url), 'utf8'));
console.log(`${recipe.title} (${recipe.language})`);
for (const c of recipe.components) for (const i of c.ingredients) console.log(`  - ${[i.amount, i.unit, i.name].filter((x) => x != null && x !== '').join(' ')}${i.swappedFrom ? `   (was: ${i.swappedFrom})` : ''}`);
const check = checkRecipe(recipe, needs);
console.log('\nCheck these yourself:');
console.log(check.length ? check.map((u) => `  - ${u.ingredient}: ${u.note}`).join('\n') : '  (nothing found by the word list; this does not mean it is safe, read every label)');
