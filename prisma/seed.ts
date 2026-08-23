import { PrismaClient, TaskStatus, TaskPriority, OrgRole } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');
  await prisma.comment.deleteMany();
  await prisma.taskAssignment.deleteMany();
  await prisma.task.deleteMany();
  await prisma.project.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.orgMember.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('password123', 12);
  const org1 = await prisma.organization.create({
    data: {
      name: 'Acme Corporation',
      slug: 'acme-corp',
    },
  });

  const org2 = await prisma.organization.create({
    data: {
      name: 'Globex Industries',
      slug: 'globex-industries',
    },
  });

  console.log('2 organizations created!');
  const user1 = await prisma.user.create({
    data: {
      email: 'alice@acme.com',
      passwordHash,
      name: 'Alice Johnson',
    },
  });

  const user2 = await prisma.user.create({
    data: {
      email: 'bob@acme.com',
      passwordHash,
      name: 'Bob Smith',
    },
  });

  const user3 = await prisma.user.create({
    data: {
      email: 'charlie@acme.com',
      passwordHash,
      name: 'Charlie Brown',
    },
  });

  const user4 = await prisma.user.create({
    data: {
      email: 'diana@globex.com',
      passwordHash,
      name: 'Diana Prince',
    },
  });

  const user5 = await prisma.user.create({
    data: {
      email: 'eve@globex.com',
      passwordHash,
      name: 'Eve Wilson',
    },
  });

  console.log('5 users created!!');
  await prisma.orgMember.createMany({
    data: [
      { userId: user1.id, orgId: org1.id, role: OrgRole.org_admin },
      { userId: user2.id, orgId: org1.id, role: OrgRole.member },
      { userId: user3.id, orgId: org1.id, role: OrgRole.member },
    ],
  });
  await prisma.orgMember.createMany({
    data: [
      { userId: user4.id, orgId: org2.id, role: OrgRole.org_admin },
      { userId: user5.id, orgId: org2.id, role: OrgRole.member },
    ],
  });

  console.log('  ✓ Org memberships created');
  const project1 = await prisma.project.create({
    data: {
      name: 'Website Redesign',
      description: 'Complete redesign of the company website with modern UI/UX',
      orgId: org1.id,
      createdBy: user1.id,
    },
  });

  const project2 = await prisma.project.create({
    data: {
      name: 'Mobile App v2',
      description: 'Version 2 of the mobile application with new features',
      orgId: org1.id,
      createdBy: user1.id,
    },
  });

  const project3 = await prisma.project.create({
    data: {
      name: 'API Integration',
      description: 'Third-party API integration for payment processing',
      orgId: org1.id,
      createdBy: user2.id,
    },
  });

  const project4 = await prisma.project.create({
    data: {
      name: 'Product Launch',
      description: 'Q4 product launch campaign and website',
      orgId: org2.id,
      createdBy: user4.id,
    },
  });

  const project5 = await prisma.project.create({
    data: {
      name: 'Internal Tools',
      description: 'Build internal tooling for team productivity',
      orgId: org2.id,
      createdBy: user4.id,
    },
  });

  console.log('  ✓ 5 projects created');
  const tasks = await Promise.all([
    prisma.task.create({
      data: {
        title: 'Design homepage mockup',
        description: 'Create wireframes and high-fidelity mockups for the new homepage',
        status: TaskStatus.done,
        priority: TaskPriority.high,
        projectId: project1.id,
        createdBy: user1.id,
        dueDate: new Date('2026-09-01'),
      },
    }),
    prisma.task.create({
      data: {
        title: 'Implement responsive navigation',
        description: 'Build mobile-first responsive navigation with hamburger menu',
        status: TaskStatus.in_progress,
        priority: TaskPriority.high,
        projectId: project1.id,
        createdBy: user1.id,
        dueDate: new Date('2026-09-15'),
      },
    }),
    prisma.task.create({
      data: {
        title: 'Set up CI/CD pipeline',
        description: 'Configure GitHub Actions for automated testing and deployment',
        status: TaskStatus.todo,
        priority: TaskPriority.medium,
        projectId: project1.id,
        createdBy: user2.id,
        dueDate: new Date('2026-09-20'),
      },
    }),
    prisma.task.create({
      data: {
        title: 'Optimize images and assets',
        description: 'Compress all images and implement lazy loading',
        status: TaskStatus.review,
        priority: TaskPriority.low,
        projectId: project1.id,
        createdBy: user3.id,
      },
    }),
    prisma.task.create({
      data: {
        title: 'Implement push notifications',
        description: 'Add Firebase Cloud Messaging for push notifications',
        status: TaskStatus.in_progress,
        priority: TaskPriority.urgent,
        projectId: project2.id,
        createdBy: user1.id,
        dueDate: new Date('2026-08-30'),
      },
    }),
    prisma.task.create({
      data: {
        title: 'Add offline mode support',
        description: 'Implement offline data caching and sync',
        status: TaskStatus.todo,
        priority: TaskPriority.high,
        projectId: project2.id,
        createdBy: user2.id,
        dueDate: new Date('2026-10-01'),
      },
    }),
    prisma.task.create({
      data: {
        title: 'Write unit tests for auth module',
        description: 'Achieve 90% coverage on authentication module',
        status: TaskStatus.todo,
        priority: TaskPriority.medium,
        projectId: project2.id,
        createdBy: user3.id,
      },
    }),

    // API Integration tasks
    prisma.task.create({
      data: {
        title: 'Research payment gateway options',
        description: 'Compare Stripe, PayPal, and Square APIs for our use case',
        status: TaskStatus.done,
        priority: TaskPriority.high,
        projectId: project3.id,
        createdBy: user2.id,
      },
    }),
    prisma.task.create({
      data: {
        title: 'Implement Stripe checkout flow',
        description: 'Build the Stripe Checkout integration with webhook handling',
        status: TaskStatus.in_progress,
        priority: TaskPriority.urgent,
        projectId: project3.id,
        createdBy: user2.id,
        dueDate: new Date('2026-09-10'),
      },
    }),
    prisma.task.create({
      data: {
        title: 'Create marketing landing page',
        description: 'Design and develop the product launch landing page',
        status: TaskStatus.review,
        priority: TaskPriority.urgent,
        projectId: project4.id,
        createdBy: user4.id,
        dueDate: new Date('2026-09-05'),
      },
    }),
    prisma.task.create({
      data: {
        title: 'Prepare press release',
        description: 'Draft press release for the product launch',
        status: TaskStatus.todo,
        priority: TaskPriority.medium,
        projectId: project4.id,
        createdBy: user5.id,
        dueDate: new Date('2026-09-15'),
      },
    }),
    prisma.task.create({
      data: {
        title: 'Build admin dashboard',
        description: 'Create an internal admin dashboard for team management',
        status: TaskStatus.in_progress,
        priority: TaskPriority.high,
        projectId: project5.id,
        createdBy: user4.id,
        dueDate: new Date('2026-10-01'),
      },
    }),
  ]);

  console.log(`  ✓ ${tasks.length} tasks created`);
  await prisma.taskAssignment.createMany({
    data: [
      { taskId: tasks[0].id, userId: user1.id, assignedBy: user1.id },
      { taskId: tasks[1].id, userId: user2.id, assignedBy: user1.id },
      { taskId: tasks[1].id, userId: user3.id, assignedBy: user1.id },
      { taskId: tasks[2].id, userId: user2.id, assignedBy: user1.id },
      { taskId: tasks[3].id, userId: user3.id, assignedBy: user2.id },
      { taskId: tasks[4].id, userId: user1.id, assignedBy: user1.id },
      { taskId: tasks[5].id, userId: user2.id, assignedBy: user1.id },
      { taskId: tasks[8].id, userId: user2.id, assignedBy: user2.id },
      { taskId: tasks[9].id, userId: user4.id, assignedBy: user4.id },
      { taskId: tasks[9].id, userId: user5.id, assignedBy: user4.id },
      { taskId: tasks[10].id, userId: user5.id, assignedBy: user4.id },
      { taskId: tasks[11].id, userId: user4.id, assignedBy: user4.id },
    ],
  });

  console.log('  ✓ Task assignments created');
  await prisma.comment.createMany({
    data: [
      {
        content: 'Homepage mockup looks great! Let\'s go with option B.',
        taskId: tasks[0].id,
        authorId: user1.id,
      },
      {
        content: 'I\'ve started working on the responsive breakpoints.',
        taskId: tasks[1].id,
        authorId: user2.id,
      },
      {
        content: 'Can we add a dark mode toggle to the navigation?',
        taskId: tasks[1].id,
        authorId: user3.id,
      },
      {
        content: 'Push notifications are working on Android, iOS is next.',
        taskId: tasks[4].id,
        authorId: user1.id,
      },
      {
        content: 'Stripe integration is 80% complete. Need to handle webhooks for subscription events.',
        taskId: tasks[8].id,
        authorId: user2.id,
      },
      {
        content: 'Landing page draft is ready for review. Please check the CTA placement.',
        taskId: tasks[9].id,
        authorId: user4.id,
      },
      {
        content: 'The CTA looks good, but can we make it more prominent?',
        taskId: tasks[9].id,
        authorId: user5.id,
      },
    ],
  });

  console.log('  ✓ Comments created');
  console.log('');
  console.log('🎉 Seed completed successfully!');
  console.log('');
  console.log('Test credentials:');
  console.log('  Acme Corp (org_admin): alice@acme.com / password123');
  console.log('  Acme Corp (member):    bob@acme.com / password123');
  console.log('  Globex (org_admin):    diana@globex.com / password123');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
