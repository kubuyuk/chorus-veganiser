# Contributing

Thanks for helping. This is a small project; the bar is: honest, tested, and never over-promising about allergies.

## Ground rules

- **Never claim safe.** No wording anywhere (skill, schemas, library, examples) may say a recipe is safe, allergen-free or guaranteed. The scanner returns hits to check, never a verdict.
- **Keep the language.** Rules must keep a recipe in the language it was written in.
- **No personal data.** Do not add real users' recipes with names, emails, addresses or anything private. Examples must be your own text or public-domain style dishes.
- **No secrets.** No keys, tokens, project ids or account details, ever.
- **No dependencies** in `src/`. Plain ES modules, Node 20+.

## Word lists (most welcome)

To add a word or a language to `src/allergens.js`: add the term, then add tests in `test/allergens.test.js` for both a hit and a plant look-alike that must not hit (for example "peanut butter" for milk). Say in the pull request where the word list comes from.

## Schemas

Do not add `minItems` or `maxItems`; the schema test fails on them (see README, "Schema notes"). Describe bounds in words.

## Before you open a pull request

```
npm test
```

Keep changes small and explain the why in the description.
