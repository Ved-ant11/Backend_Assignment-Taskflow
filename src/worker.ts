import { Worker, Queue } from 'bullmq';
import { createRedisConnection } from './config/redis';
import { processEmailJob } from './jobs/processors/email.processor';
import { QUEUE_NAMES } from './config/queue';

console.log('🔧 Starting TaskFlow Worker...');

const connection = createRedisConnection();

const emailWorker = new Worker(
  QUEUE_NAMES.EMAIL,
  processEmailJob,
  {
    connection,
    concurrency: 5,                    // process up to 5 jobs concurrently
    limiter: {
      max: 50,                         // Bonus: global rate limit — 50 emails/minute
      duration: 60000,
    },
  }
);

emailWorker.on('completed', (job) => {
  console.log(`Job ${job.id} completed successfully!`);
});

emailWorker.on('failed', (job, error) => {
  if (job) {
    console.error(`Job ${job.id} failed (attempt ${job.attemptsMade}/${job.opts.attempts || 3}): ${error.message}!`);
    if (job.attemptsMade >= (job.opts.attempts || 3)) {
      console.error(`Job ${job.id} moved to dead-letter state after ${job.attemptsMade} attempts`);
      console.error(`Job data: ${JSON.stringify(job.data)}`);
      console.error(`Final error: ${error.message}`);
    }
  }
});

emailWorker.on('error', (error) => {
  console.error('Worker error:', error);
});

emailWorker.on('ready', () => {
  console.log('✅ Email worker ready and listening for jobs');
});

const shutdown = async (signal: string) => {
  console.log(`\n${signal} received. Shutting down worker gracefully...`);
  await emailWorker.close();
  await connection.quit();
  console.log('Worker shut down.');
  process.exit(0);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

console.log('TaskFlow Worker started — processing email notifications!!');
