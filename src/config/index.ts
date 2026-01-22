import { config } from 'dotenv';

config();

export const appConfig = {
  port: parseInt(process.env.PORT || '3000'),
  nodeEnv: process.env.NODE_ENV || 'development',
  todoist: {
    apiUrl: process.env.TODOIST_API_URL || 'https://api.todoist.com/rest/v2'
  },
  sync: {
    retryLimit: parseInt(process.env.SYNC_RETRY_LIMIT || '3'),
    cronSchedule: process.env.SYNC_CRON_SCHEDULE || '*/5 * * * *'
  }
};
