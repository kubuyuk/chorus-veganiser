import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const dir = new URL('../schemas/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));

/** Every key named minItems or maxItems anywhere in the document. */
function badKeys(node, path = '', out = []) {
  if (Array.isArray(node)) node.forEach((x, i) => badKeys(x, `${path}[${i}]`, out));
  else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (k === 'minItems' || k === 'maxItems') out.push(`${path}.${k}`);
      badKeys(v, `${path}.${k}`, out);
    }
  }
  return out;
}

describe('schemas', () => {
  it('are valid JSON with no array bounds (some model APIs reject them in nested schemas)', () => {
    assert.ok(files.length >= 3);
    for (const f of files) assert.deepEqual(badKeys(JSON.parse(readFileSync(new URL(f, dir), 'utf8'))), [], f);
  });

  it('the answer schema asks for the language and every ingredient', () => {
    const s = JSON.parse(readFileSync(new URL('veganise-answer.schema.json', dir), 'utf8'));
    assert.deepEqual(s.required, ['ingredients', 'language']);
  });

  it('example outputs have the required fields of the finished-recipe schema', () => {
    const s = JSON.parse(readFileSync(new URL('veganised-recipe.schema.json', dir), 'utf8'));
    for (const n of ['menemen', 'mercimek', 'carbonara', 'pad-thai']) {
      const r = JSON.parse(readFileSync(new URL(`../examples/${n}/veganised.json`, import.meta.url), 'utf8'));
      for (const k of s.required) assert.ok(k in r, `${n}.${k}`);
    }
  });
});
