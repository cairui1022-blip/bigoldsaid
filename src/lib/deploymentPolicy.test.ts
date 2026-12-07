import assert from 'node:assert/strict';
import test from 'node:test';
import * as policy from './deploymentPolicy.ts';

test('the initial admin password cannot be claimed in production even if local setup was enabled', () => {
  assert.equal(policy.allowAdminBootstrap({ NODE_ENV: 'production', ENABLE_LOCAL_ADMIN_SETUP: 'true', HOST: '127.0.0.1' }), false);
  assert.equal(policy.allowAdminBootstrap({ NODE_ENV: 'development' }), false);
  assert.equal(policy.allowAdminBootstrap({ NODE_ENV: 'development', ENABLE_LOCAL_ADMIN_SETUP: 'true', HOST: '0.0.0.0' }), false);
  assert.equal(policy.allowAdminBootstrap({ NODE_ENV: 'development', ENABLE_LOCAL_ADMIN_SETUP: 'true', HOST: '127.0.0.1' }), true);
});

test('a production instance stops instead of minting sessions with a transient key', () => {
  assert.throws(() => policy.assertDeploymentConfig({ NODE_ENV: 'production' }), /AUTH_SESSION_SECRET/);
  assert.throws(() => policy.assertDeploymentConfig({ NODE_ENV: 'production', AUTH_SESSION_SECRET: 'short' }), /AUTH_SESSION_SECRET/);
  assert.doesNotThrow(() => policy.assertDeploymentConfig({ NODE_ENV: 'production', AUTH_SESSION_SECRET: 'test-key-at-least-thirty-two-characters' }));
  assert.doesNotThrow(() => policy.assertDeploymentConfig({ NODE_ENV: 'development' }));
});
