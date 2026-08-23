
import { emailQueue } from '../../config/queue';
import { NotFoundError } from '../../utils/errors';

function mapJobStatus(state: string): string {
  const stateMap: Record<string, string> = {
    waiting: 'pending',
    delayed: 'pending',
    active: 'active',
    completed: 'completed',
    failed: 'failed',
  };
  return stateMap[state] || state;
}

export async function getJobStatus(jobId: string) {
  const job = await emailQueue.getJob(jobId);

  if (!job) {
    throw new NotFoundError('Job');
  }

  const state = await job.getState();

  return {
    id: job.id,
    status: mapJobStatus(state),
    data: job.data,
    result: job.returnvalue,
    failedReason: job.failedReason || null,
    attemptsMade: job.attemptsMade,
    maxAttempts: job.opts.attempts || 3,
    createdAt: job.timestamp ? new Date(job.timestamp).toISOString() : null,
    processedAt: job.processedOn ? new Date(job.processedOn).toISOString() : null,
    completedAt: job.finishedOn ? new Date(job.finishedOn).toISOString() : null,
  };
}
