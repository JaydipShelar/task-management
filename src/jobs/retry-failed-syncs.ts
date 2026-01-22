import 'reflect-metadata';
import { config } from 'dotenv';
import { AppDataSource } from '../config/data-source';
import { SyncService } from '../services/SyncService';

config();

/**
 * Standalone script to retry failed syncs.
 * Can be run manually or via cron: npm run sync:retry
 */
async function main(): Promise<void> {
  console.log('Starting failed sync retry job...');

  try {
    await AppDataSource.initialize();
    console.log('Database connected');

    const syncService = new SyncService();
    await syncService.runSyncForAllUsers();

    console.log('Failed sync retry job completed');
  } catch (error) {
    console.error('Failed sync retry job error:', error);
    process.exit(1);
  } finally {
    await AppDataSource.destroy();
  }
}

main();
