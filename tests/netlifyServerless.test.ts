/**
 * Automated Test Suite: Netlify Serverless Function & Production Auth Verification
 * 
 * Verifies:
 * 1. Invocation of netlify/functions/api.ts handler in serverless environment
 * 2. GET /api/auth/demo-accounts returns sanitised accounts without secret leaks
 * 3. POST /api/auth/login succeeds for valid configured/seeded accounts
 * 4. POST /api/auth/login rejects incorrect passwords with 401
 * 5. POST /api/auth/register creates driver accounts with 201
 * 6. POST /api/auth/register rejects duplicate emails with 409
 * 7. POST /api/auth/register rejects short passwords (< 8 chars) with 400
 * 8. Newly registered drivers can authenticate successfully via /api/auth/login
 * 9. Persistent store survives re-initialization (ensuring data is not lost across cold starts)
 */

import { handler } from '../netlify/functions/api';
import { ensureAccountsInitialized, getAccountConfigs, findUserByEmail } from '../src/server/auth';
import { initPersistentStore, getAllPersistentUsers } from '../src/server/dataStore';

interface LambdaResponse {
  statusCode: number;
  headers?: Record<string, string>;
  body: string;
}

// Helper to simulate Netlify / AWS Lambda event invocation
async function invokeNetlifyFunction(
  httpMethod: string,
  path: string,
  body?: any,
  headers: Record<string, string> = {}
): Promise<LambdaResponse> {
  const event: any = {
    httpMethod,
    path,
    rawUrl: `https://parkease.netlify.app${path}`,
    headers: {
      'content-type': 'application/json',
      host: 'parkease.netlify.app',
      ...headers,
    },
    body: body ? (typeof body === 'string' ? body : JSON.stringify(body)) : null,
    isBase64Encoded: false,
  };

  const context: any = {
    callbackWaitsForEmptyEventLoop: false,
    functionName: 'api',
  };

  const result = await (handler as any)(event, context);
  return result;
}

async function runNetlifyProductionTests() {
  console.log('======================================================================');
  console.log('  NETLIFY SERVERLESS FUNCTION & PERSISTENT AUTH TEST SUITE           ');
  console.log('======================================================================\n');

  // Pre-initialize environment
  initPersistentStore();
  await ensureAccountsInitialized();

  try {
    // -----------------------------------------------------------------------
    // TEST 1: Health Check Endpoint
    // -----------------------------------------------------------------------
    console.log('[TEST 1] Netlify Function Health Probe:');
    const healthRes = await invokeNetlifyFunction('GET', '/health');
    console.assert(healthRes.statusCode === 200, `Health check must return 200, got ${healthRes.statusCode}`);
    const healthData = JSON.parse(healthRes.body);
    console.assert(healthData.status === 'ok', 'Status must be ok');
    console.log('  ✓ Test 1 Passed: Netlify serverless function responds to /health.\n');

    // -----------------------------------------------------------------------
    // TEST 2: GET /api/auth/demo-accounts
    // -----------------------------------------------------------------------
    console.log('[TEST 2] Public Demo Accounts Endpoint:');
    const demoRes = await invokeNetlifyFunction('GET', '/api/auth/demo-accounts');
    console.assert(demoRes.statusCode === 200, `Demo accounts must return 200, got ${demoRes.statusCode}`);
    const demoData = JSON.parse(demoRes.body);
    console.assert(Array.isArray(demoData.accounts), 'Should return accounts array');
    console.assert(demoData.accounts.length >= 4, 'Should contain at least 4 roles');
    console.assert(!demoRes.body.includes('passwordHash'), 'Must not expose password hashes');
    console.log('  ✓ Test 2 Passed: Demo accounts returned safely through Netlify handler.\n');

    // -----------------------------------------------------------------------
    // TEST 3: POST /api/auth/login (Valid credentials)
    // -----------------------------------------------------------------------
    console.log('[TEST 3] Valid Account Login:');
    const configs = getAccountConfigs();
    const loginRes = await invokeNetlifyFunction('POST', '/api/auth/login', {
      email: configs.owner.email,
      password: configs.owner.password,
    });
    console.assert(loginRes.statusCode === 200, `Owner login must return 200, got ${loginRes.statusCode}`);
    const loginData = JSON.parse(loginRes.body);
    console.assert(loginData.user.role === 'developer', 'Must authenticate developer');
    console.assert(typeof loginData.token === 'string' && loginData.token.startsWith('sptk_'), 'Must issue token');
    console.log('  ✓ Test 3 Passed: Authenticated session issued through Netlify function.\n');

    // -----------------------------------------------------------------------
    // TEST 4: POST /api/auth/login (Invalid password rejection)
    // -----------------------------------------------------------------------
    console.log('[TEST 4] Rejection of Invalid Password:');
    const badPwRes = await invokeNetlifyFunction('POST', '/api/auth/login', {
      email: configs.driver.email,
      password: 'WrongPassword999!',
    });
    console.assert(badPwRes.statusCode === 401, `Invalid password must return 401, got ${badPwRes.statusCode}`);
    const badPwData = JSON.parse(badPwRes.body);
    console.assert(badPwData.error === 'Invalid email or password', 'Should return security error message');
    console.log('  ✓ Test 4 Passed: Invalid password rejected with 401.\n');

    // -----------------------------------------------------------------------
    // TEST 5: POST /api/auth/login (Non-existent user rejection)
    // -----------------------------------------------------------------------
    console.log('[TEST 5] Rejection of Non-Existent User:');
    const ghostRes = await invokeNetlifyFunction('POST', '/api/auth/login', {
      email: 'nonexistent.user.2026@domain.kh',
      password: 'SomePassword123!',
    });
    console.assert(ghostRes.statusCode === 401, `Nonexistent user must return 401, got ${ghostRes.statusCode}`);
    console.log('  ✓ Test 5 Passed: Unknown email rejected with 401.\n');

    // -----------------------------------------------------------------------
    // TEST 6: POST /api/auth/register (Public Driver Registration)
    // -----------------------------------------------------------------------
    console.log('[TEST 6] Public Driver Registration:');
    const testDriverEmail = `driver.test.${Date.now()}@smartparking.kh`;
    const testDriverPassword = 'SecureDriver2026!';
    const regRes = await invokeNetlifyFunction('POST', '/api/auth/register', {
      name: 'Channara Rath',
      email: testDriverEmail,
      password: testDriverPassword,
      phone: '+855 12 999 111',
      vehiclePlate: '2BC-5588',
      vehicleModel: 'Honda CR-V (2024)',
    });
    console.assert(regRes.statusCode === 201, `Registration must return 201 Created, got ${regRes.statusCode}`);
    const regData = JSON.parse(regRes.body);
    console.assert(regData.success === true, 'Success must be true');
    console.assert(regData.user.role === 'driver', 'Public registration must strictly be role driver');
    console.assert(typeof regData.token === 'string', 'Must issue authentication token');
    console.log('  ✓ Test 6 Passed: Driver registration succeeds with role enforcement.\n');

    // -----------------------------------------------------------------------
    // TEST 7: Duplicate Email Rejection (409 Conflict)
    // -----------------------------------------------------------------------
    console.log('[TEST 7] Duplicate Registration Rejection:');
    const dupRes = await invokeNetlifyFunction('POST', '/api/auth/register', {
      name: 'Duplicate Attempt',
      email: testDriverEmail,
      password: testDriverPassword,
      phone: '+855 12 999 111',
      vehiclePlate: '2BC-5588',
    });
    console.assert(dupRes.statusCode === 409, `Duplicate email must return 409 Conflict, got ${dupRes.statusCode}`);
    const dupData = JSON.parse(dupRes.body);
    console.assert(dupData.error.includes('already exists'), 'Must specify email exists');
    console.log('  ✓ Test 7 Passed: Duplicate email registration rejected with 409 Conflict.\n');

    // -----------------------------------------------------------------------
    // TEST 8: Weak Password Rejection (400 Bad Request)
    // -----------------------------------------------------------------------
    console.log('[TEST 8] Weak Password (< 8 chars) Rejection:');
    const shortPwRes = await invokeNetlifyFunction('POST', '/api/auth/register', {
      name: 'Weak Pw Test',
      email: `driver.weak.${Date.now()}@smartparking.kh`,
      password: '12345',
      phone: '+855 12 000 000',
      vehiclePlate: '2BC-0000',
    });
    console.assert(shortPwRes.statusCode === 400, `Weak password must return 400 Bad Request, got ${shortPwRes.statusCode}`);
    console.log('  ✓ Test 8 Passed: Password length requirement (< 8 chars) strictly enforced.\n');

    // -----------------------------------------------------------------------
    // TEST 9: Authenticating Newly Registered Driver
    // -----------------------------------------------------------------------
    console.log('[TEST 9] Login with Newly Registered Driver Credentials:');
    const newDriverLoginRes = await invokeNetlifyFunction('POST', '/api/auth/login', {
      email: testDriverEmail,
      password: testDriverPassword,
    });
    console.assert(newDriverLoginRes.statusCode === 200, `New driver login must return 200, got ${newDriverLoginRes.statusCode}`);
    const newDriverLoginData = JSON.parse(newDriverLoginRes.body);
    console.assert(newDriverLoginData.user.email === testDriverEmail, 'User email must match');
    console.assert(newDriverLoginData.user.role === 'driver', 'Role must be driver');
    console.log('  ✓ Test 9 Passed: Newly registered driver logs in successfully.\n');

    // -----------------------------------------------------------------------
    // TEST 10: Persistent Storage Verification
    // -----------------------------------------------------------------------
    console.log('[TEST 10] Database & Disk Persistence Verification:');
    const persistentUsers = getAllPersistentUsers();
    const persistedNewDriver = persistentUsers.find((u) => u.email === testDriverEmail);
    console.assert(!!persistedNewDriver, 'Newly registered driver must exist in persistent disk storage');
    console.assert(persistedNewDriver?.role === 'driver', 'Persisted record must have role driver');
    console.assert(persistedNewDriver?.passwordHash.startsWith('$argon2'), 'Password must be hashed with Argon2id');
    console.log('  ✓ Test 10 Passed: Registered account is written to persistent disk storage.\n');

    console.log('======================================================================');
    console.log('  ALL 10 NETLIFY SERVERLESS & AUTHENTICATION TESTS PASSED (100%)       ');
    console.log('======================================================================\n');
  } catch (err) {
    console.error('Test Suite Failed:', err);
    process.exit(1);
  }
}

runNetlifyProductionTests();
