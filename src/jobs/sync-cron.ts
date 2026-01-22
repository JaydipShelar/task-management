import cron from 'node-cron';
import { SyncService } from '../services/SyncService';
import { appConfig } from '../config';

const syncService = new SyncService();

export function startSyncCron(): void {
  const schedule = appConfig.sync.cronSchedule;
  
  console.log(`Starting sync cron job with schedule: ${schedule}`);
  
  cron.schedule(schedule, async () => {
    console.log(`[${new Date().toISOString()}] Running scheduled sync...`);
    
    try {
      await syncService.runSyncForAllUsers();
      console.log(`[${new Date().toISOString()}] Scheduled sync completed`);
    } catch (error) {
      console.error(`[${new Date().toISOString()}] Scheduled sync failed:`, error);
    }
  });
}
