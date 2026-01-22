import 'reflect-metadata';
import express from 'express';
import { config } from 'dotenv';
import { AppDataSource } from './config/data-source';
import { appConfig } from './config';
import routes from './routes';
import { errorHandler } from './middleware/errorHandler';
import { startSyncCron } from './jobs/sync-cron';

config();

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api', routes);

// Error handler
app.use(errorHandler);

// Start server
async function bootstrap(): Promise<void> {
  try {
    // Initialize database connection
    await AppDataSource.initialize();
    console.log('Database connection established');

    // Start sync cron job
    startSyncCron();

    // Start Express server
    app.listen(appConfig.port, () => {
      console.log(`Server running on port ${appConfig.port}`);
      console.log(`Environment: ${appConfig.nodeEnv}`);
      console.log(`API available at http://localhost:${appConfig.port}/api`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

bootstrap();
