import { PrismaClient, Role, TicketPriority, TicketStatus } from '@prisma/client';
import { hash } from 'bcryptjs';
import { computeSlaDueAt, type TicketPriority as SharedPriority } from '@service-desk/shared';

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'Passw0rd!';

const HOUR = 3_600_000;
const now = new Date();
const hoursAgo = (h: number): Date => new Date(now.getTime() - h * HOUR);

interface SeedTicket {
  title: string;
  description: string;
  status: TicketStatus;
  priority: SharedPriority;
  category?: string;
  author: string;
  assignee?: string;
  ageHours: number;
  resolvedHoursAgo?: number;
}

const tickets: SeedTicket[] = [
  {
    title: 'VPN disconnects every 10 minutes',
    description: 'Since Monday morning the office VPN drops every ten minutes and needs a reconnect.',
    status: TicketStatus.in_progress,
    priority: TicketPriority.high,
    category: 'Network',
    author: 'eve@example.com',
    assignee: 'bob@servicedesk.local',
    ageHours: 30,
  },
  {
    title: 'Cannot print from floor 3',
    description: 'The floor 3 printer shows "offline" for everyone since the update on Tuesday.',
    status: TicketStatus.open,
    priority: TicketPriority.medium,
    category: 'Hardware',
    author: 'eve@example.com',
    ageHours: 50,
  },
  {
    title: 'Laptop will not boot after BIOS update',
    description: 'Finance laptop loops on the vendor logo after last night automatic BIOS update.',
    status: TicketStatus.open,
    priority: TicketPriority.urgent,
    category: 'Hardware',
    author: 'eve@example.com',
    ageHours: 12,
  },
  {
    title: 'Request: second monitor',
    description: 'Please provide a second monitor for the accounting desk, screen flickers.',
    status: TicketStatus.resolved,
    priority: TicketPriority.low,
    category: 'Hardware',
    author: 'eve@example.com',
    assignee: 'nina@servicedesk.local',
    ageHours: 120,
    resolvedHoursAgo: 96,
  },
  {
    title: 'Outlook keeps asking for credentials',
    description: 'Every ten minutes Outlook asks for the password although the account is active.',
    status: TicketStatus.in_progress,
    priority: TicketPriority.medium,
    category: 'Account',
    author: 'eve@example.com',
    assignee: 'nina@servicedesk.local',
    ageHours: 20,
  },
  {
    title: 'Shared drive \\files\audit is read-only',
    description: 'The audit folder became read-only for the whole team this morning.',
    status: TicketStatus.open,
    priority: TicketPriority.high,
    category: 'Access',
    author: 'eve@example.com',
    ageHours: 40,
  },
  {
    title: 'Wi-Fi dead in meeting room B',
    description: 'No Wi-Fi signal in meeting room B since the ceiling panels were replaced.',
    status: TicketStatus.resolved,
    priority: TicketPriority.medium,
    category: 'Network',
    author: 'eve@example.com',
    assignee: 'bob@servicedesk.local',
    ageHours: 200,
    resolvedHoursAgo: 180,
  },
  {
    title: 'New hire needs a CRM account',
    description: 'Incoming analyst starts next Monday and needs CRM read-write access.',
    status: TicketStatus.closed,
    priority: TicketPriority.medium,
    category: 'Access',
    author: 'eve@example.com',
    assignee: 'bob@servicedesk.local',
    ageHours: 300,
    resolvedHoursAgo: 280,
  },
  {
    title: 'Docking station USB ports dead',
    description: 'Neither USB port on the dock charges or reads devices since the dock fell off the desk.',
    status: TicketStatus.open,
    priority: TicketPriority.low,
    category: 'Hardware',
    author: 'eve@example.com',
    ageHours: 60,
  },
  {
    title: 'Email forwarding to personal address',
    description: 'Please forward my email while I am on parental leave next month.',
    status: TicketStatus.resolved,
    priority: TicketPriority.low,
    category: 'Account',
    author: 'eve@example.com',
    assignee: 'nina@servicedesk.local',
    ageHours: 90,
    resolvedHoursAgo: 70,
  },
  {
    title: 'Projector in room A has no HDMI input',
    description: 'HDMI port on the meeting room A projector does not detect any laptop.',
    status: TicketStatus.open,
    priority: TicketPriority.medium,
    category: 'Hardware',
    author: 'eve@example.com',
    ageHours: 9,
  },
  {
    title: 'ERP reports time out',
    description: 'The monthly sales report runs longer than five minutes and then times out.',
    status: TicketStatus.in_progress,
    priority: TicketPriority.high,
    category: 'Software',
    author: 'eve@example.com',
    assignee: 'bob@servicedesk.local',
    ageHours: 26,
  },
  {
    title: 'Zoom mic not detected',
    description: 'Zoom does not see the headset microphone although Teams does.',
    status: TicketStatus.closed,
    priority: TicketPriority.low,
    category: 'Software',
    author: 'eve@example.com',
    assignee: 'nina@servicedesk.local',
    ageHours: 160,
    resolvedHoursAgo: 150,
  },
  {
    title: 'Stuck in VPN password loop after reset',
    description: 'After the self-service password reset the VPN keeps rejecting the new password.',
    status: TicketStatus.open,
    priority: TicketPriority.urgent,
    category: 'Access',
    author: 'eve@example.com',
    ageHours: 14,
  },
];

async function main(): Promise<void> {
  await prisma.comment.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await hash(DEMO_PASSWORD, 10);
  const users = await Promise.all([
    prisma.user.create({ data: { email: 'admin@servicedesk.local', name: 'Alex Admin', role: Role.admin, passwordHash } }),
    prisma.user.create({ data: { email: 'bob@servicedesk.local', name: 'Bob Agent', role: Role.agent, passwordHash } }),
    prisma.user.create({ data: { email: 'nina@servicedesk.local', name: 'Nina Agent', role: Role.agent, passwordHash } }),
    prisma.user.create({ data: { email: 'eve@example.com', name: 'Eve Requester', role: Role.requester, passwordHash } }),
  ]);
  const byEmail = new Map(users.map((user) => [user.email, user]));

  const categories = await Promise.all([
    prisma.category.create({ data: { name: 'Network', slaHours: 8, created_by: users[0].id } }),
    prisma.category.create({ data: { name: 'Hardware', slaHours: 48, created_by: users[0].id } }),
    prisma.category.create({ data: { name: 'Account', slaHours: 24, created_by: users[0].id } }),
    prisma.category.create({ data: { name: 'Access', slaHours: 16, created_by: users[0].id } }),
    prisma.category.create({ data: { name: 'Software', slaHours: 36, created_by: users[0].id } }),
  ]);
  const categoryByName = new Map(categories.map((category) => [category.name, category]));

  for (const seed of tickets) {
    const createdAt = hoursAgo(seed.ageHours);
    const category = seed.category ? categoryByName.get(seed.category) : undefined;
    if (!category) throw new Error(`Unknown category: ${seed.category}`);
    const ticket = await prisma.ticket.create({
      data: {
        title: seed.title,
        description: seed.description,
        status: seed.status,
        priority: seed.priority,
        categoryId: category.id,
        authorId: byEmail.get(seed.author)!.id,
        assigneeId: seed.assignee ? byEmail.get(seed.assignee)!.id : null,
        createdAt,
        slaDueAt: computeSlaDueAt(createdAt, seed.priority, category.slaHours),
        resolvedAt: seed.resolvedHoursAgo !== undefined ? hoursAgo(seed.resolvedHoursAgo) : null,
      },
    });

    const author = byEmail.get(seed.author)!;
    const assignee = seed.assignee ? byEmail.get(seed.assignee) : undefined;
    await prisma.comment.create({
      data: { ticketId: ticket.id, authorId: assignee?.id ?? author.id, body: 'Reproduced, looking into it now.' },
    });
    await prisma.comment.create({
      data: { ticketId: ticket.id, authorId: author.id, body: 'Thanks! Let me know if you need remote access.' },
    });
  }

  console.log(`seeded ${users.length} users, ${categories.length} categories, ${tickets.length} tickets`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
