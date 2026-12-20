import { PrismaClient, StaffRole, TriageLevel, TokenStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  if ((await prisma.user.count()) > 0) {
    console.log('QueueSense seed skipped: records already exist.');
    return;
  }

  const hash = await bcrypt.hash('QueueSense!2026', 10);
  await prisma.user.createMany({
    data: [
      { email: 'supervisor@queuesense.local', passwordHash: hash, fullName: 'Nisha Verma (Flow Supervisor)', role: StaffRole.SUPERVISOR },
      { email: 'triage@queuesense.local', passwordHash: hash, fullName: 'Nurse Leo Grant', role: StaffRole.TRIAGE_NURSE },
      { email: 'desk@queuesense.local', passwordHash: hash, fullName: 'Maya Brooks (Check-In Desk)', role: StaffRole.DESK_AGENT },
    ],
  });

  const sp1 = await prisma.servicePoint.create({
    data: { code: 'ED-TRG', name: 'Emergency Triage', floor: 'Ground Floor', avgServiceMinutes: 10, activeCounters: 2, congestionThreshold: 4 },
  });
  const sp2 = await prisma.servicePoint.create({
    data: { code: 'OPD-CAR', name: 'Cardiology Clinic', floor: '2nd Floor', avgServiceMinutes: 15, activeCounters: 2, congestionThreshold: 5 },
  });
  const sp3 = await prisma.servicePoint.create({
    data: { code: 'LAB-PHL', name: 'Phlebotomy & Diagnostics', floor: '1st Floor', avgServiceMinutes: 8, activeCounters: 3, congestionThreshold: 6 },
  });

  await prisma.queueToken.createMany({
    data: [
      { tokenNumber: 'ED-001', patientName: 'Arjun Patel', contactPhone: '+91-98000-10001', contactEmail: 'arjun@example.com', triage: TriageLevel.EMERGENCY, priorityScore: 100, status: TokenStatus.WAITING, servicePointId: sp1.id },
      { tokenNumber: 'ED-002', patientName: 'Sofia Rossi', contactPhone: '+91-98000-10002', triage: TriageLevel.URGENT, priorityScore: 70, status: TokenStatus.WAITING, servicePointId: sp1.id },
      { tokenNumber: 'CAR-001', patientName: 'Daniel Cho', contactPhone: '+91-98000-10003', appointmentCode: 'APT-4021', triage: TriageLevel.STANDARD, priorityScore: 40, status: TokenStatus.IN_SERVICE, counterName: 'Desk C1', servicePointId: sp2.id, calledAt: new Date() },
      { tokenNumber: 'LAB-001', patientName: 'Grace Osei', contactPhone: '+91-98000-10004', triage: TriageLevel.ROUTINE, priorityScore: 20, status: TokenStatus.WAITING, servicePointId: sp3.id },
    ],
  });

  console.log('QueueSense seed completed successfully.');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
