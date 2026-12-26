# veganiser

An agent skill, prompts, JSON schemas and a small allergen keyword scanner for turning any recipe into a plant-based one **in the recipe's own language** (a Turkish menemen stays Turkish).

> **Honest limits.** The recipe is written by an AI model and can be wrong. The allergen scanner is a word list, not a food database. Nothing here is allergy, medical or dietary advice, and nothing here ever says a recipe is "safe" or "allergen-free". Read every label yourself. For a serious allergy, ask a qualified professional.

## Try it online

No setup needed: the hosted [Chorus recipe veganiser](https://joinchorus.web.app/veganise/) does this in the browser. It is part of [Chorus](https://joinchorus.web.app/), a home app for the people you live with.

## What is in the box

| Path | What |
|---|---|
| `skill/veganise-recipe/SKILL.md` | The skill (Claude skill format) plus `references/` with the full rules |
| `schemas/` | Plain JSON Schema for stage 1 (extraction), stage 2 (answer) and the finished recipe |
| `src/allergens.js` | Dependency-free ES module: input validation and the English + Turkish allergen scanner |
| `examples/` | Four recipes: `input.txt` and `veganised.json` (menemen, mercimek, carbonara; pad thai is hand-written) |
| `test/` | `node --test` tests |
| `demo/scan.mjs` | Text-only command-line demo, no network |

## How it works

1. **Read** free recipe text into structure (`schemas/recipe-extraction.schema.json`), keeping the original wording and language. Each step can list which ingredients it uses (plain data links, with an optional share for split ingredients).
2. **Adapt** the structured recipe (`skill/veganise-recipe/references/rules.md`): swap what is not vegan for the closest everyday substitute, keep every unchanged line word for word, list what could not be fixed, and give the language code (`schemas/veganise-answer.schema.json`).
3. **Check**: run the scanner over the final ingredient names for any allergens the person chose. Hits go to a "check these yourself" list. Nothing is hidden or declared safe.

## Use the skill with Claude

Copy `skill/veganise-recipe/` into a skills folder, for example `~/.claude/skills/veganise-recipe/` (personal) or `.claude/skills/veganise-recipe/` in a project. Then ask:

- "Veganise this recipe: <paste it>"
- "Make this menemen plant-based and keep it in Turkish: <paste it>"
- "Veganise this pad thai. I have a peanut allergy and want to avoid sesame."
- "Veganise this and show the result as JSON that follows schemas/veganised-recipe.schema.json."

## Use it with any other LLM

The skill is plain Markdown. Paste `SKILL.md` and `references/rules.md` as the system prompt, add the recipe and the needs (see `references/allergens.md` for the exact wording of each diet and allergen), and ask for JSON that follows `schemas/veganise-answer.schema.json`. Number the ingredients (`i0_0`, ...) and the steps (`s0`, ...) in your prompt so the answer can refer to them by id. Validate the answer in your own code and retry once with the exact problem if it fails (see "Retry" in `rules.md`).

## The scanner

```js
import { parseNeeds, findHits, checkRecipe } from './src/index.js';

const needs = parseNeeds({ peanut: 'allergy', sesame: 'avoid' }, 'kiwi'); // null if anything is invalid
findHits(['crushed peanuts', 'sesame oil', 'lime'], needs);
// [{ ingredient: 'crushed peanuts', flags: [{ allergen: 'peanut', level: 'allergy' }] }, ...]
```

- Eleven allergens: peanut, treeNut, milk, egg, gluten, soy, fish, shellfish, sesame, mustard, celery. Two levels: `allergy` and `avoid`. Free text "other" up to 80 characters.
- English and Turkish. Turkish also matches spellings typed without the special letters (`findik`) and Turkish endings.
- Plant words that look like hits are stripped first: oat milk, peanut butter, butternut, eggplant, flax egg, rice noodles, oyster mushrooms.
- It errs on the cautious side: for example "vegan beyaz peynir" is still flagged for milk. A hit is a prompt to check, not a verdict.
- It reads ingredient names only, not steps, and knows no brands or other languages.

Try it: `node demo/scan.mjs pad-thai peanut sesame`.

## Tests

```
npm test
```

Needs Node 20 or newer. No dependencies to install.

## Schema notes

The schemas deliberately have **no `minItems` / `maxItems`** on arrays. Some model APIs (we hit this with Gemini structured output) reject a nested schema that carries array bounds and answer with an invalid-argument error. The limits (at most 10 components, 60 ingredients per component, 60 steps, 20 unfixed notes) are written in the descriptions and should be enforced in your own code after the answer arrives. A test fails if the keys ever come back.

## Limits and what is not here

- It is a skill and a library, not a hosted service: no API calls, keys, accounts or usage limits are included. If you run it behind a public form, add your own limits and abuse protection.
- Quality depends on the model you use. Always show the "what changed" list and the "check these yourself" list.
- Only English and Turkish keyword lists. Other languages work for the rewriting but not for the scanner.

## Licence

MIT, see `LICENSE`. Contributions: see `CONTRIBUTING.md`.
