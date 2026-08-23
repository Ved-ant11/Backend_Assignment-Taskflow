import { Job } from 'bullmq';

export interface EmailJobData {
  type: string;
  assigneeId: string;
  assigneeName: string;
  assigneeEmail: string;
  taskId: string;
  taskTitle: string;
  assignedBy: string;
}

export async function processEmailJob(job: Job<EmailJobData>) {
  const { assigneeName, assigneeEmail, taskTitle, type } = job.data;

  console.log('──────────────────────────────────────');
  console.log(`📧 Processing email job: ${job.id}`);
  console.log(`   Type: ${type}`);
  console.log(`   To: ${assigneeName} <${assigneeEmail}>`);
  console.log(`   Subject: You have been assigned to task "${taskTitle}"`);
  console.log(`   Attempt: ${job.attemptsMade + 1} / ${job.opts.attempts || 3}`);
  console.log('──────────────────────────────────────');
  await new Promise((resolve) => setTimeout(resolve, 100 + Math.random() * 200));

  return {
    sent: true,
    to: assigneeEmail,
    subject: `Task assigned: ${taskTitle}`,
    sentAt: new Date().toISOString(),
  };
}
