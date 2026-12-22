import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeBasePath} from '../scripts/paths.mjs';
test('Pages paths work for root, nested project paths and reject external scopes',()=>{
  assert.equal(normalizeBasePath('/'),'/');
  assert.equal(normalizeBasePath('/morse-angular'),'/morse-angular/');
  assert.equal(normalizeBasePath('/morse-angular/'),'/morse-angular/');
  for(const path of ['https://other.example/','//other.example/','/../','/foo?bar','/foo#bar'])assert.throws(()=>normalizeBasePath(path));
});
