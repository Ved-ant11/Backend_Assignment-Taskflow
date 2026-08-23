import { Queue } from 'bullmq';
import { redisConnection } from './redis';

export const emailQueue = new Queue('email-notifications', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000, 
    },
    removeOnComplete: {
      count: 1000, 
    },
    removeOnFail: false, 
  },
});

export const QUEUE_NAMES = {
  EMAIL: 'email-notifications',
} as const;
