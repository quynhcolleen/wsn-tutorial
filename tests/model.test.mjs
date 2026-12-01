import assert from 'node:assert/strict';
import { test } from 'node:test';
import { receiveEnergy, transmitEnergy, crossover, gardenHop, batterySteps, clockEvents, createRoute, choosePath, sendRoute, validEdges, edges } from '../src/lib/lesson-model.js';

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.001, `${actual} ≈ ${expected}`);

test('radio matches the Python example in microjoules', () => {
  near(transmitEnergy(4000, 30), 236);
  near(transmitEnergy(4000, 100), 720);
  near(transmitEnergy(4000, crossover), 507.692);
  near(receiveEnergy(4000), 200);
});

test('the garden range includes the boundary and a relay spans the illustrated distance', () => {
  assert.equal(gardenHop(25), true);
  assert.equal(gardenHop(26), false);
  assert.equal(gardenHop(44 / 2), true);
});

test('two forwarded readings drain the relay and leave both sensors with three bars', () => {
  assert.deepEqual(batterySteps.at(-1).charge, { A: 3, B: 3, R: 0 });
  assert.deepEqual(batterySteps.map(step => step.house), [null, null, 28, 28, 26]);
});

test('the clock models delivery, an expired TTL, and an exhausted relay', () => {
  assert.deepEqual(clockEvents('ok').map(e => e.time), [0, 8, 24, 24, 40]);
  assert.equal(clockEvents('ok').at(-1).holder, 'H');
  assert.equal(clockEvents('ok').at(-1).energy, 632);
  assert.equal(clockEvents('ttl').at(-1).ttl, 0);
  assert.equal(clockEvents('dead').at(-1).holder, 'B');
  assert.equal(clockEvents('dead').at(-1).time, 24);
});

test('route selection and energy account for delivery separately from dead nodes', () => {
  const initial = createRoute();
  const short = choosePath(initial, 'short', 0.5);
  const long = choosePath(initial, 'gear', 0.5);
  assert.deepEqual(short, ['A', 'B', 'H']);
  assert.deepEqual(long, ['A', 'C', 'D', 'H']);
  assert.deepEqual(choosePath(initial, 'mte', 0.5), short);
  assert.deepEqual(choosePath(initial, 'gear', 1), short);
  const first = sendRoute(initial, short, 'short');
  assert.equal(first.log[0].delivered, true);
  assert.deepEqual(first.log[0].deaths, ['B']);
  assert.equal(first.charge.B, 0);
  assert.equal(initial.charge.B, 240);
  assert.deepEqual(choosePath(first, 'short', 0.5), long);
  const second = sendRoute(first, long, 'short');
  assert.equal(sendRoute(second, long, 'short'), second);
});

test('topology includes pairs exactly at the 20 m range', () => {
  assert.deepEqual(validEdges, ['AB', 'BC', 'CH']);
  assert.equal(edges.find(edge => edge.id === 'CH').distance, 20);
  assert.equal(edges.find(edge => edge.id === 'AC').distance, 35);
});
