import assert from 'node:assert/strict';
import test from 'node:test';
import * as budget from './aiBudget.ts';

const before = Date.parse('2026-12-03T15:59:59Z');
const after = before + 1000;
const caps = { guest: 3, member: 6, instance: 8 };

test('guest and members share an instance cap but have separate daily caps', () => {
  const meter = budget.createAiBudget(caps);
  assert.equal(meter.reserve('guest', 'same-id', 3, before), 'ok');
  assert.equal(meter.reserve('guest', 'same-id', 1, before), 'actor');
  assert.equal(meter.reserve('member', 'same-id', 4, before), 'ok');
  assert.equal(meter.reserve('guest', 'other', 2, before), 'instance');
  assert.equal(meter.reserve('guest', 'other', 1, before), 'ok');
  assert.equal(meter.reserve('member', 'another', 1, before), 'instance');
});

test('quota resets at the Beijing calendar boundary', () => {
  const meter = budget.createAiBudget(caps);
  assert.equal(meter.reserve('guest', 'x', 3, before), 'ok');
  assert.equal(meter.reserve('guest', 'x', 3, after), 'ok');
});

test('zero disables an audience and malformed limits fall back to defaults', () => {
  const meter = budget.createAiBudget(budget.readAiBudgetConfig({ AI_GUEST_DAILY_UNITS: '0', AI_MEMBER_DAILY_UNITS: 'oops' }));
  assert.equal(meter.reserve('guest', 'x', 1, before), 'actor');
  assert.equal(meter.reserve('member', 'x', 1, before), 'ok');
});
