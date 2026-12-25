# Output formats

1. **Stage 1** returns `schemas/recipe-extraction.schema.json`.
2. **Stage 2** returns `schemas/veganise-answer.schema.json`: `ingredients` (every one, with ids), `steps` (changed ones only), `unfixed`, `language`.
3. **Merged result** follows `schemas/veganised-recipe.schema.json`: components with ingredients (`swappedFrom` when swapped), steps (`changed`, `uses`), `swaps`, `unfixed`, `notes`. Examples are in `examples/*/veganised.json`.

When you answer a person directly (not through code), present: the title and servings, the ingredients (mark swapped ones), the method (mark changed steps), "What changed" as plain sentences ("tereyağı yerine vegan tereyağı kullanıldı." in a Turkish recipe), and "Check these yourself". Finish with one line: "Written by an AI model. Check it over and any allergies before you cook."

Return JSON only when asked for JSON, with no text around it.
