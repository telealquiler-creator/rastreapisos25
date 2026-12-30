import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CREDITS_ENABLED,
  parseCreditsEnabledValue,
} from './featureFlags';

test('credits are hidden by default', () => {
  assert.equal(DEFAULT_CREDITS_ENABLED, false);
});

test('parseCreditsEnabledValue handles booleans, strings, and invalid inputs', () => {
  assert.equal(parseCreditsEnabledValue(true), true);
  assert.equal(parseCreditsEnabledValue(false), false);
  assert.equal(parseCreditsEnabledValue('1'), true);
  assert.equal(parseCreditsEnabledValue('0'), false);
  assert.equal(parseCreditsEnabledValue('true'), true);
  assert.equal(parseCreditsEnabledValue('false'), false);
  assert.equal(parseCreditsEnabledValue(null), null);
  assert.equal(parseCreditsEnabledValue(undefined), null);
  assert.equal(parseCreditsEnabledValue('maybe'), null);
});
