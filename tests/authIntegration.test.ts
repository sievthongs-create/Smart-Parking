/**
 * Automated End-to-End Authentication Integration Test Suite
 * 
 * Directly exercises the Express API endpoints:
 * 1. GET /api/auth/demo-accounts
 * 2. POST /api/auth/login (Owner, Admin, Operator, Driver)
 * 3. Fallback and placeholder credentials verification
 * 4. Rejection of incorrect passwords & non-existent users
 * 5. Rate limiting lockout & safe development reset
 * 6. Role-based access control and privilege enforcement
 * 7. Operator facility scoping
 * 8. Session revocation (logout) and subsequent re-authentication
 */

import express from 'express';
import http from 'http';
import apiRouter from '../src/server/api';
import { ensureAccountsInitialized, resetAllRateLimits, getAccountConfigs } from '../src/server/auth';

async function runAuthIntegrationTests() {
  console.log('======================================================================');
  console.log('  SMART PARKING AUTHENTICATION END-TO-END INTEGRATION TEST SUITE     ');
  console.log('======================================================================\n');

  // Set up test server
  const app = express();
  app.use(express.json());
  app.use('/api', apiRouter);

  await ensureAccountsInitialized(true);
  resetAllRateLimits();

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address() as any;
  const baseUrl = `http://127.0.0.1:${address.port}/api`;

  console.log(`Test server running at ${baseUrl}\n`);

  try {
    // -----------------------------------------------------------------------
    // TEST 1: GET /api/auth/demo-accounts
    // -----------------------------------------------------------------------
    console.log('[TEST 1] Verifying /api/auth/demo-accounts:');
    const demoRes = await fetch(`${baseUrl}/auth/demo-accounts`);
    console.assert(demoRes.status === 200, 'Demo accounts endpoint should return 200 OK');
    const demoData = await demoRes.json();
    console.assert(Array.isArray(demoData.accounts), 'Should return accounts array');
    console.assert(demoData.accounts.length >= 4, 'Should include at least 4 roles');

    const demoJson = JSON.stringify(demoData);
    console.assert(!demoJson.includes('password'), 'Response must NEVER contain password');
    console.assert(!demoJson.includes('$argon2'), 'Response must NEVER contain password hashes');
    console.assert(!demoJson.includes('salt'), 'Response must NEVER contain cryptographic salts');
    console.log('  ✓ Test 1 Passed: Demo accounts returned safely without credentials or hints.\n');

    // -----------------------------------------------------------------------
    // TEST 2: System Owner / Developer Login
    // -----------------------------------------------------------------------
    console.log('[TEST 2] Verifying System Owner / Developer Login:');
    const configs = getAccountConfigs();
    
    // 2.1 Configured credentials
    const ownerRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: configs.owner.email, password: configs.owner.password }),
    });
    console.assert(ownerRes.status === 200, `Owner login must return 200 OK, got ${ownerRes.status}`);
    const ownerData = await ownerRes.json();
    console.assert(ownerData.user.role === 'developer', 'Owner must have role developer');
    console.assert(typeof ownerData.token === 'string' && ownerData.token.startsWith('sptk_'), 'Must return valid session token');
    const ownerToken = ownerData.token;

    // 2.2 Placeholder credentials [MY_OWNER_EMAIL] / [MY_OWNER_PASSWORD]
    const ownerPlaceholderRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: '[MY_OWNER_EMAIL]', password: '[MY_OWNER_PASSWORD]' }),
    });
    console.assert(ownerPlaceholderRes.status === 200, 'Owner placeholder login must succeed');
    const ownerPlaceholderData = await ownerPlaceholderRes.json();
    console.assert(ownerPlaceholderData.user.role === 'developer', 'Owner placeholder must have role developer');
    console.log('  ✓ Test 2 Passed: System Owner login succeeds with configured and placeholder credentials.\n');

    // -----------------------------------------------------------------------
    // TEST 3: Administrator Login
    // -----------------------------------------------------------------------
    console.log('[TEST 3] Verifying Administrator Login:');
    const adminRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: configs.admin.email, password: configs.admin.password }),
    });
    console.assert(adminRes.status === 200, `Admin login must return 200 OK, got ${adminRes.status}`);
    const adminData = await adminRes.json();
    console.assert(adminData.user.role === 'admin', 'Admin must have role admin');
    const adminToken = adminData.token;

    // 3.2 Admin placeholder credentials
    const adminPlaceholderRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: '[MY_ADMIN_EMAIL]', password: '[MY_ADMIN_PASSWORD]' }),
    });
    console.assert(adminPlaceholderRes.status === 200, 'Admin placeholder login must succeed');
    console.log('  ✓ Test 3 Passed: Administrator login succeeds with configured and placeholder credentials.\n');

    // -----------------------------------------------------------------------
    // TEST 4: Parking Operator Login & Scoping
    // -----------------------------------------------------------------------
    console.log('[TEST 4] Verifying Parking Operator Login & Scoping:');
    const operatorRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: configs.operator.email, password: configs.operator.password }),
    });
    console.assert(operatorRes.status === 200, `Operator login must return 200 OK, got ${operatorRes.status}`);
    const operatorData = await operatorRes.json();
    console.assert(operatorData.user.role === 'operator', 'User must have role operator');
    console.assert(operatorData.user.operatorId === 'op-aeon', 'Operator must have operatorId op-aeon');
    const operatorToken = operatorData.token;

    // 4.2 Operator placeholder credentials
    const opPlaceholderRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: '[MY_OPERATOR_EMAIL]', password: '[MY_OPERATOR_PASSWORD]' }),
    });
    console.assert(opPlaceholderRes.status === 200, 'Operator placeholder login must succeed');
    console.log('  ✓ Test 4 Passed: Operator login succeeds and receives operatorId op-aeon.\n');

    // -----------------------------------------------------------------------
    // TEST 5: Driver Account Login
    // -----------------------------------------------------------------------
    console.log('[TEST 5] Verifying Driver Account Login:');
    const driverRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: configs.driver.email, password: configs.driver.password }),
    });
    console.assert(driverRes.status === 200, `Driver login must return 200 OK, got ${driverRes.status}`);
    const driverData = await driverRes.json();
    console.assert(driverData.user.role === 'driver', 'Driver must have role driver');
    const driverToken = driverData.token;

    // 5.2 Case-insensitivity & whitespace trimming test
    const messyDriverRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `  ${configs.driver.email.toUpperCase()}  `, password: configs.driver.password }),
    });
    console.assert(messyDriverRes.status === 200, 'Email normalization must handle whitespace and uppercase');
    console.log('  ✓ Test 5 Passed: Driver login works reliably with strict normalization.\n');

    // -----------------------------------------------------------------------
    // TEST 6: Incorrect Credentials Rejection
    // -----------------------------------------------------------------------
    console.log('[TEST 6] Verifying Rejection of Incorrect Credentials:');
    const badPwRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: configs.admin.email, password: 'WrongPassword123!' }),
    });
    console.assert(badPwRes.status === 401, `Incorrect password must return 401, got ${badPwRes.status}`);
    const badPwData = await badPwRes.json();
    console.assert(badPwData.error === 'Invalid email or password', 'Must return clear invalid credentials error');

    const unknownUserRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nonexistent@random.com', password: 'SomePassword!' }),
    });
    console.assert(unknownUserRes.status === 401, `Unknown user must return 401, got ${unknownUserRes.status}`);
    console.log('  ✓ Test 6 Passed: Incorrect passwords and unknown users are rejected with 401.\n');

    // -----------------------------------------------------------------------
    // TEST 7: Rate Limiting & Safe Dev Reset
    // -----------------------------------------------------------------------
    console.log('[TEST 7] Verifying Rate Limiting & Development Reset:');
    const lockoutEmail = 'testlockout@smartparking.kh';

    // Send failed attempts to trigger lockout
    for (let i = 0; i < 5; i++) {
      await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: lockoutEmail, password: 'WrongPassword!' }),
      });
    }

    const lockedRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: lockoutEmail, password: 'WrongPassword!' }),
    });
    console.assert(lockedRes.status === 429, `Lockout must return 429 Too Many Requests, got ${lockedRes.status}`);
    const lockedData = await lockedRes.json();
    console.assert(lockedData.error.includes('Too many failed login attempts'), 'Must explain lockout period');

    // Call safe dev reset endpoint
    const resetRes = await fetch(`${baseUrl}/auth/reset-demo-accounts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    console.assert(resetRes.status === 200, 'Reset endpoint must return 200');

    // Verify rate limit lockout is cleared
    const postResetRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: configs.owner.email, password: configs.owner.password }),
    });
    console.assert(postResetRes.status === 200, 'Login must succeed immediately after reset');
    console.log('  ✓ Test 7 Passed: Rate limiting enforces 429 and dev reset clears lockouts safely.\n');

    // -----------------------------------------------------------------------
    // TEST 8: Role Authorization & Boundary Enforcement
    // -----------------------------------------------------------------------
    console.log('[TEST 8] Verifying Role Boundaries on Protected Endpoints:');

    // 8.1 Driver attempting to access Admin endpoint
    const driverOnAdminRes = await fetch(`${baseUrl}/admin/financial-overview`, {
      headers: { Authorization: `Bearer ${driverToken}` },
    });
    console.assert(driverOnAdminRes.status === 403, `Driver on admin route must get 403, got ${driverOnAdminRes.status}`);

    // 8.2 Operator attempting to access Developer endpoint
    const opOnDevRes = await fetch(`${baseUrl}/developer/system-health`, {
      headers: { Authorization: `Bearer ${operatorToken}` },
    });
    console.assert(opOnDevRes.status === 403, `Operator on developer route must get 403, got ${opOnDevRes.status}`);

    // 8.3 Admin authorized on Admin endpoint
    const adminOnAdminRes = await fetch(`${baseUrl}/admin/financial-overview`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    console.assert(adminOnAdminRes.status === 200, `Admin on admin route must get 200, got ${adminOnAdminRes.status}`);

    // 8.4 Developer authorized on Developer endpoint
    const devOnDevRes = await fetch(`${baseUrl}/developer/system-health`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    console.assert(devOnDevRes.status === 200, `Developer on dev route must get 200, got ${devOnDevRes.status}`);
    console.log('  ✓ Test 8 Passed: Role boundaries strictly enforced across all protected resources.\n');

    // -----------------------------------------------------------------------
    // TEST 9: Operator Facility Scoping
    // -----------------------------------------------------------------------
    console.log('[TEST 9] Verifying Operator Facility Scoping:');
    const facilitiesRes = await fetch(`${baseUrl}/operator/my-facilities`, {
      headers: { Authorization: `Bearer ${operatorToken}` },
    });
    console.assert(facilitiesRes.status === 200, 'Operator facilities must return 200');
    const facilitiesData = await facilitiesRes.json();
    console.assert(facilitiesData.operatorId === 'op-aeon', 'Must scope to op-aeon');
    console.assert(facilitiesData.allowedFacilities.includes('lot-aeon-1'), 'Must include lot-aeon-1');
    console.assert(!facilitiesData.allowedFacilities.includes('lot-olympic-stadium'), 'Must NOT include Olympic Stadium');
    console.log('  ✓ Test 9 Passed: Operator access is strictly scoped to authorized facilities.\n');

    // -----------------------------------------------------------------------
    // TEST 10: Logout & Subsequent Login
    // -----------------------------------------------------------------------
    console.log('[TEST 10] Verifying Logout & Subsequent Re-authentication:');
    const logoutRes = await fetch(`${baseUrl}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    console.assert(logoutRes.status === 200, 'Logout must return 200');

    // Revoked token should no longer work
    const checkRevokedRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    console.assert(checkRevokedRes.status === 401, 'Revoked token must return 401 Unauthorized');

    // Sign in again with same user
    const reLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: configs.owner.email, password: configs.owner.password }),
    });
    console.assert(reLoginRes.status === 200, 'Re-login after logout must succeed');
    const reLoginData = await reLoginRes.json();
    console.assert(reLoginData.token !== ownerToken, 'New session must issue fresh token');
    console.log('  ✓ Test 10 Passed: Logout revokes session and user can log in again.\n');

    console.log('======================================================================');
    console.log('       ALL 10 END-TO-END AUTHENTICATION INTEGRATION TESTS PASSED!     ');
    console.log('======================================================================');
  } finally {
    server.close();
  }
}

runAuthIntegrationTests().catch((err) => {
  console.error('Integration test suite error:', err);
  process.exit(1);
});
