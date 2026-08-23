import { app } from './app';
import { config } from './config';
import { prisma } from './config/database';

async function main() {
  try {
    await prisma.$connect();
    console.log('Connected to PostgreSQL');
  } catch (error) {
    console.error('Failed to connect to PostgreSQL:', error);
    process.exit(1);
  }
  const server = app.listen(config.PORT, () => {
    console.log(`TaskFlow API running on port ${config.PORT}`);
    console.log(`Swagger UI: ${config.API_BASE_URL}/api-docs`);
    console.log(`Health check: ${config.API_BASE_URL}/health`);
  });
  const shutdown = async (signal: string) => {
    console.log(`\n${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      console.log('Server closed.');
      process.exit(0);
    });
    setTimeout(() => {
      console.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
