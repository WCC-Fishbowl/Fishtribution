import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCatchSearch } from '../lib/catch-search.ts';
import { suggestFish } from '../app/log-catch/fish-identification.ts';
import { FISH_SPECIES as FISH_LABELS } from '../lib/types/fishSpecies.ts';

const filters = { searches: null, taxon_searches: null, user_searches: null,
  bait_lure_select: null, use_location: false, date_select: null,
  time_start_select: null, time_end_select: null, offset: 60 };

test('search parses documented pipe and comma separators and resets pagination', () => {
  const next = parseCatchSearch(' Tuna | USER:John_S, taxon: Salmo ', filters);
  assert.deepEqual(next.searches, ['tuna']);
  assert.deepEqual(next.user_searches, ['john_s']);
  assert.deepEqual(next.taxon_searches, ['salmo']);
  assert.equal(next.offset, 0);
  assert.equal(filters.offset, 60);
});
test('empty terms and no bait filter become null without clearing date and time', () => {
  const next = parseCatchSearch('user: | taxon: , ', { ...filters, bait_lure_select: 'exclude', date_select: '2026-12-01', time_start_select: '23:00' });
  assert.equal(next.searches, null);
  assert.equal(next.user_searches, null);
  assert.equal(next.taxon_searches, null);
  assert.equal(next.bait_lure_select, null);
  assert.equal(next.date_select, '2026-12-01');
  assert.equal(next.time_start_select, '23:00');
});
test('a new search replaces old user and species terms', () => {
  const next = parseCatchSearch('bluegill', { ...filters, user_searches: ['other'], taxon_searches: ['salmo'] });
  assert.equal(next.user_searches, null);
  assert.equal(next.taxon_searches, null);
  assert.deepEqual(next.searches, ['bluegill']);
});
const output = () => new Float32Array(26 * 8400);
const setScore = (data, label, anchor, score) => { data[(label + 4) * 8400 + anchor] = score; };
test('model class order and bounding-box channels are handled correctly', () => {
  assert.equal(FISH_LABELS.length, 22);
  const data = output();
  data[0] = 640;
  setScore(data, 3, 3, 0.4);
  setScore(data, 13, 8399, 0.9);
  const result = suggestFish(data);
  assert.equal(result.scientificName, 'lepomis macrochirus');
  assert.ok(Math.abs(result.confidence - 0.9) < 0.00001);
});
test('empty, malformed and low-score model outputs produce no suggestion', () => {
  assert.equal(suggestFish(new Float32Array(22)), null);
  assert.equal(suggestFish(output()), null);
  const data = output();
  setScore(data, 1, 0, 0.1);
  setScore(data, 2, 1, NaN);
  setScore(data, 3, 2, 2);
  assert.equal(suggestFish(data), null);
});
test('last species class is included', () => {
  const data = output();
  setScore(data, 21, 2, 0.8);
  assert.equal(suggestFish(data).scientificName, 'lota lota');
});
