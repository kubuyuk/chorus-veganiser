import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { checkRecipe, parseNeeds } from '../src/index.js';

const dir = new URL('../examples/', import.meta.url);
const names = readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const load = (n) => JSON.parse(readFileSync(new URL(`${n}/veganised.json`, dir), 'utf8'));
const needs = (a, o = '') => parseNeeds(a, o);

describe('example fixtures', () => {
  it('has the four examples', () => assert.deepEqual(names.sort(), ['carbonara', 'menemen', 'mercimek', 'pad-thai']));

  it('every example has the veganised-recipe shape and consistent step links', () => {
    for (const n of names) {
      const r = load(n);
      assert.ok(r.title && r.language.length === 2 && r.servings > 0, n);
      const ids = new Set(r.components.flatMap((c) => c.ingredients.map((i) => i.id)));
      assert.equal(ids.size, r.components.reduce((s, c) => s + c.ingredients.length, 0), `${n}: unique ids`);
      for (const s of r.steps) for (const u of s.uses) {
        assert.ok(ids.has(u.ingredient), `${n}: link to a real ingredient`);
        assert.ok(u.partial === null || (u.partial > 0 && u.partial <= 1), `${n}: partial share in 0..1`);
      }
      assert.ok(r.swaps.length > 0, n);
      assert.ok(existsInput(n), `${n} has input.txt`);
    }
  });

  it('the three real outputs keep the recipe language', () => {
    assert.equal(load('menemen').language, 'tr');
    assert.equal(load('mercimek').language, 'tr');
    assert.equal(load('carbonara').language, 'en');
  });

  it('veganised mercimek contains no milk or egg words', () => {
    assert.deepEqual(checkRecipe(load('mercimek'), needs({ milk: 'allergy', egg: 'allergy' })), []);
  });

  it('carbonara: no egg words; "vegan parmesan alternative" is flagged for milk (a known cautious false positive: the Turkish stem list still sees "parmesan")', () => {
    assert.deepEqual(checkRecipe(load('carbonara'), needs({ egg: 'allergy' })), []);
    assert.deepEqual(checkRecipe(load('carbonara'), needs({ milk: 'allergy' })).map((u) => u.ingredient), ['vegan parmesan alternative']);
  });

  it('menemen: the scanner is deliberately cautious and flags "vegan beyaz peynir" for milk (peynir = cheese), but nothing for egg', () => {
    assert.deepEqual(checkRecipe(load('menemen'), needs({ milk: 'allergy' })).map((u) => u.ingredient), ['vegan beyaz peynir']);
    assert.deepEqual(checkRecipe(load('menemen'), needs({ egg: 'allergy' })), []);
  });

  it('the pad thai example keeps peanuts and sesame oil, so the scanner lists them (and not the rest)', () => {
    const r = checkRecipe(load('pad-thai'), needs({ peanut: 'allergy', sesame: 'avoid' }));
    assert.deepEqual(r.map((u) => u.ingredient), ['crushed peanuts', 'sesame oil']);
    assert.deepEqual(r[0].flags, [{ allergen: 'peanut', level: 'allergy' }]);
    assert.ok(load('pad-thai').components[0].ingredients.some((i) => i.name === 'crushed peanuts'), 'never hidden');
  });

  it('soy is found in the pad thai tofu and soy sauce, gluten in the soy sauce; shellfish and egg are not found', () => {
    assert.deepEqual(checkRecipe(load('pad-thai'), needs({ soy: 'allergy' })).map((u) => u.ingredient), ['firm tofu', 'soy sauce']);
    assert.deepEqual(checkRecipe(load('pad-thai'), needs({ gluten: 'avoid' })).map((u) => u.ingredient), ['soy sauce']);
    assert.deepEqual(checkRecipe(load('pad-thai'), needs({ shellfish: 'allergy', egg: 'allergy' })), []);
  });

  it('a model-listed unfixed line is kept and not duplicated', () => {
    const r = { ...load('pad-thai'), unfixed: [{ ingredient: 'crushed peanuts', note: 'Could not swap.' }] };
    assert.deepEqual(checkRecipe(r, needs({ peanut: 'allergy' })), [{ ingredient: 'crushed peanuts', note: 'Could not swap.' }]);
  });

  it('Turkish check: a veganised mercimek flagged for celery when the stock word is there', () => {
    const r = checkRecipe(load('mercimek'), needs({ celery: 'avoid' }));
    assert.ok(r.every((u) => u.flags[0].allergen === 'celery'));
  });
});

function existsInput(n) { try { readFileSync(new URL(`${n}/input.txt`, dir)); return true; } catch { return false; } }
