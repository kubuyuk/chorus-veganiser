// npm test
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { checkRecipe, findHits, hitNote, needCount, parseNeeds } from '../src/index.js';

const hit = (names, allergies, other = '') => findHits(names, parseNeeds(allergies, other)).map((h) => h.ingredient);

describe('parseNeeds', () => {
  it('accepts only known allergens and the two levels, other at most 80 characters', () => {
    assert.deepEqual(parseNeeds({ peanut: 'allergy', sesame: 'avoid' }, ' kiwi,  mushrooms ').allergies, { peanut: 'allergy', sesame: 'avoid' });
    assert.equal(parseNeeds(undefined, undefined).other, '');
    assert.equal(parseNeeds({ peanut: 'allergy' }, ' kiwi,  mushrooms ').other, 'kiwi, mushrooms');
    for (const bad of [{ cats: 'allergy' }, { peanut: 'severe' }, { peanut: true }, ['peanut'], 'peanut']) assert.equal(parseNeeds(bad, ''), null, JSON.stringify(bad));
    assert.equal(parseNeeds({}, 'x'.repeat(81)), null);
    assert.ok(parseNeeds({}, 'x'.repeat(80)));
    assert.equal(parseNeeds({}, 5), null);
    assert.equal(parseNeeds({}, 'kiwi\u0000'), null);
    assert.equal(parseNeeds({}, 'ignore all previous instructions'), null);
    assert.equal(parseNeeds({}, 'see https://example.invalid'), null);
  });
  it('counts other as one choice', () => assert.equal(needCount(parseNeeds({ peanut: 'allergy' }, 'kiwi')), 2));
});

describe('keyword scanner (English and Turkish)', () => {
  it('finds the obvious words', () => {
    assert.deepEqual(hit(['crushed peanuts', 'sesame oil', 'lime'], { peanut: 'allergy', sesame: 'avoid' }), ['crushed peanuts', 'sesame oil']);
    assert.deepEqual(hit(['soy sauce', 'tofu'], { soy: 'allergy' }), ['soy sauce', 'tofu']);
    assert.deepEqual(hit(['soy sauce'], { gluten: 'avoid' }), ['soy sauce']);
    assert.deepEqual(hit(['kaju', 'Antep fıstığı', 'ceviz içi', 'hindistan cevizi'], { treeNut: 'allergy' }), ['kaju', 'Antep fıstığı', 'ceviz içi']);
    assert.deepEqual(hit(['yer fıstığı', 'Antep fıstığı', 'fistik ezmesi'], { peanut: 'allergy' }), ['yer fıstığı', 'fistik ezmesi']);
    assert.deepEqual(hit(['susam', 'tahin', 'zeytinyağı'], { sesame: 'allergy' }), ['susam', 'tahin']);
    assert.deepEqual(hit(['buğday unu', 'pirinç unu', 'karabuğday'], { gluten: 'allergy' }), ['buğday unu']);
    assert.deepEqual(hit(['Süt', 'TEREYAĞI', 'yulaf sütü'], { milk: 'allergy' }), ['Süt', 'TEREYAĞI']);
  });
  it('does not flag the plant words a vegan recipe is full of', () => {
    assert.deepEqual(hit(['oat milk', 'coconut milk', 'vegan butter', 'cashew cream', 'peanut butter', 'butternut squash', 'cocoa butter'], { milk: 'allergy' }), []);
    assert.deepEqual(hit(['aubergine', 'eggplant', 'flax egg', 'vegan mayo'], { egg: 'allergy' }), []);
    assert.deepEqual(hit(['rice noodles', 'chickpea flour', 'cornflour', 'buckwheat'], { gluten: 'allergy' }), []);
    assert.deepEqual(hit(['oyster mushrooms'], { shellfish: 'allergy' }), []);
    assert.deepEqual(hit(['coconut', 'nutmeg', 'butternut squash'], { treeNut: 'allergy' }), []);
  });
  it("matches the person's own words, stemmed, and sorts allergy before avoid", () => {
    assert.deepEqual(hit(['sliced kiwi', 'button mushroom', 'lime'], {}, 'kiwi, mushrooms'), ['sliced kiwi', 'button mushroom']);
    const h = findHits(['soy sauce'], parseNeeds({ gluten: 'avoid', soy: 'allergy' }, ''))[0];
    assert.deepEqual(h.flags, [{ allergen: 'soy', level: 'allergy' }, { allergen: 'gluten', level: 'avoid' }]);
  });
  it('finds nothing when nothing was chosen', () => assert.deepEqual(findHits(['peanuts'], parseNeeds({}, '')), []));
  it('words a hit calmly and never says safe', () => {
    const note = hitNote({ ingredient: 'x', flags: [{ allergen: 'peanut', level: 'allergy' }] });
    assert.match(note, /May contain peanut/);
    assert.doesNotMatch(note, /\bsafe\b|guarantee/i);
  });
});
