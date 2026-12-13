import { createId } from '../db/ids';
import { runMigrations } from '../db/migrator';
import { closePool, getPool } from '../db/pool';
import { PgEventRepository } from '../repositories/events.repo';
import { PgUserRepository } from '../repositories/users.repo';
import { hashPassword } from '../services/password';

async function main(): Promise<void> {
  const pool = getPool();
  await runMigrations(pool);

  const usersRepo = new PgUserRepository(pool);
  const eventsRepo = new PgEventRepository(pool);

  const adminEmail = 'admin@eventdesk.local';
  let admin = await usersRepo.findByEmail(adminEmail);
  if (!admin) {
    admin = await usersRepo.create({
      id: createId(),
      name: 'Desk Administrator',
      email: adminEmail,
      passwordHash: await hashPassword('Admin123!'),
      role: 'admin'
    });
  }

  const demoEmail = 'demo@eventdesk.local';
  const existingDemo = await usersRepo.findByEmail(demoEmail);
  if (!existingDemo) {
    await usersRepo.create({
      id: createId(),
      name: 'Demo Attendee',
      email: demoEmail,
      passwordHash: await hashPassword('Demo123!'),
      role: 'user'
    });
  }

  const samples = [
    {
      eventCode: 'CON-2027-01',
      name: 'Midnight Brass & Strings',
      venue: 'Symphony Pavilion, Mumbai',
      category: 'concert',
      eventTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ticketPriceCents: 2499,
      seatsAvailable: 120
    },
    {
      eventCode: 'CONF-2027-02',
      name: 'Craftsmanship & Systems Summit',
      venue: 'Conclave Hall, Ahmedabad',
      category: 'conference',
      eventTime: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      ticketPriceCents: 4900,
      seatsAvailable: 85
    },
    {
      eventCode: 'THE-2027-03',
      name: 'The Glass Stage',
      venue: 'Prithvi Blackbox, Pune',
      category: 'theatre',
      eventTime: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
      ticketPriceCents: 1850,
      seatsAvailable: 42
    },
    {
      eventCode: 'SPT-2027-04',
      name: 'City Floodlight Invitational',
      venue: 'Municipal Turf Arena, Bengaluru',
      category: 'sports',
      eventTime: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      ticketPriceCents: 3500,
      seatsAvailable: 0
    },
    {
      eventCode: 'MOV-2027-05',
      name: 'Neon Metropolis — IMAX 70mm',
      venue: 'PVR Director’s Cut, Delhi',
      category: 'movie',
      eventTime: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
      ticketPriceCents: 1650,
      seatsAvailable: 34
    },
    {
      eventCode: 'COM-2027-06',
      name: 'Late Night Crowdwork Special',
      venue: 'The Habitat, Mumbai',
      category: 'comedy',
      eventTime: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000),
      ticketPriceCents: 1400,
      seatsAvailable: 22
    },
    {
      eventCode: 'SPT-2027-07',
      name: 'Western Premier T20 Qualifier',
      venue: 'Narendra Modi Stadium, Ahmedabad',
      category: 'sports',
      eventTime: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      ticketPriceCents: 4200,
      seatsAvailable: 48
    }
  ];

  for (const item of samples) {
    const exists = await eventsRepo.findByCode(item.eventCode);
    if (!exists) {
      await eventsRepo.create({
        id: createId(),
        ...item,
        createdBy: admin.id
      });
    }
  }

  console.log(
    'Seed completed (admin@eventdesk.local / Admin123!, demo@eventdesk.local / Demo123!).'
  );
  await closePool();
}

void main().catch(async (err) => {
  console.error('Seed failed:', err);
  await closePool();
  process.exit(1);
});
