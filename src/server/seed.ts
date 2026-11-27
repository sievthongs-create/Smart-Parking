/**
 * Development Seed Script for Smart Parking Prototype
 * 
 * Usage:
 *   npx tsx src/server/seed.ts
 * 
 * Securely hashes seed credentials using Argon2id and verifies initialization.
 */

import { ensureAccountsInitialized, getAccountConfigs, userStore } from './auth';

async function main() {
  console.log('--- Initializing Smart Parking Prototype Demo Accounts ---');
  const success = await ensureAccountsInitialized(true);

  if (!success) {
    console.error('Failed to initialize demo accounts.');
    process.exit(1);
  }

  const configs = getAccountConfigs();
  console.log('Demo accounts seeded successfully with Argon2id cryptographic hashes:\n');
  
  userStore.forEach((u) => {
    console.log(`• Role: [${u.role.toUpperCase()}]`);
    console.log(`  Name: ${u.name}`);
    console.log(`  Email: ${u.email}`);
    if (u.operatorId) {
      console.log(`  Facility / Operator ID: ${u.operatorId}`);
    }
    console.log(`  Aliases: ${u.aliases?.join(', ') || 'none'}`);
    console.log(`  Password Hash: ${u.passwordHash.slice(0, 28)}... [Argon2id]`);
    console.log('');
  });

  console.log('Initialization completed successfully.');
}

main().catch((err) => {
  console.error('Seed script encountered error:', err);
  process.exit(1);
});
