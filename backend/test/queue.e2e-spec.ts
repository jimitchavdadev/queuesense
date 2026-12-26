import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('QueueSense API & Triage Priority Integration', () => {
  let app: INestApplication;
  let token: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  }, 20000);

  afterAll(async () => {
    await app.close();
  });

  it('rejects unauthenticated call-next and authenticates staff', async () => {
    const board = await request(app.getHttpServer()).get('/api/queue/board').expect(200);
    const ed = board.body.servicePoints.find((s: { code: string }) => s.code === 'ED-TRG');
    expect(ed).toBeDefined();

    await request(app.getHttpServer())
      .post('/api/queue/call-next')
      .send({ servicePointId: ed.id, counterName: 'Triage Bay 1' })
      .expect(401);

    const login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'supervisor@queuesense.local', password: 'QueueSense!2026' })
      .expect(201);
    token = login.body.accessToken;
    expect(token).toBeTruthy();
  });

  it('prioritizes EMERGENCY over ROUTINE, dispatches notifications, and completes token', async () => {
    const board = await request(app.getHttpServer()).get('/api/queue/board').expect(200);
    const ed = board.body.servicePoints.find((s: { code: string }) => s.code === 'ED-TRG');
    expect(ed).toBeDefined();

    await request(app.getHttpServer())
      .post('/api/queue/check-in')
      .send({ patientName: 'Routine Walkin', contactPhone: '+91-90000-00001', triage: 'ROUTINE', servicePointId: ed.id })
      .expect(201);

    const emergencyRes = await request(app.getHttpServer())
      .post('/api/queue/check-in')
      .send({
        patientName: 'Emergency Walkin',
        contactPhone: '+91-90000-00002',
        contactEmail: 'emergency@example.com',
        appointmentCode: 'APT-909',
        triage: 'EMERGENCY',
        servicePointId: ed.id,
      })
      .expect(201);
    expect(emergencyRes.body.appointmentCode).toBe('APT-909');

    const called = await request(app.getHttpServer())
      .post('/api/queue/call-next')
      .set('Authorization', `Bearer ${token}`)
      .send({ servicePointId: ed.id, counterName: 'Triage Bay 1' })
      .expect(201);
    expect(called.body.triage).toBe('EMERGENCY');

    const completed = await request(app.getHttpServer())
      .patch(`/api/queue/tokens/${called.body.id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'COMPLETED' })
      .expect(200);
    expect(completed.body.status).toBe('COMPLETED');

    const updatedBoard = await request(app.getHttpServer()).get('/api/queue/board').expect(200);
    expect(updatedBoard.body.throughput.completedToday).toBeGreaterThanOrEqual(1);
    expect(updatedBoard.body.notifications.some((n: { channel: string }) => n.channel === 'EMAIL')).toBe(true);
  }, 15000);

  it('rejects non-UUID token IDs with 400 and prevents concurrent double-call of the same token', async () => {
    await request(app.getHttpServer())
      .patch('/api/queue/tokens/not-a-uuid/status')
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'COMPLETED' })
      .expect(400);

    const board = await request(app.getHttpServer()).get('/api/queue/board').expect(200);
    const sp = board.body.servicePoints[1] ?? board.body.servicePoints[0];
    const c1 = await request(app.getHttpServer())
      .post('/api/queue/check-in')
      .send({ patientName: 'Race A', contactPhone: '+91-90000-11111', triage: 'URGENT', servicePointId: sp.id })
      .expect(201);
    const c2 = await request(app.getHttpServer())
      .post('/api/queue/check-in')
      .send({ patientName: 'Race B', contactPhone: '+91-90000-22222', triage: 'STANDARD', servicePointId: sp.id })
      .expect(201);

    const [call1, call2] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/queue/call-next')
        .set('Authorization', `Bearer ${token}`)
        .send({ servicePointId: sp.id, counterName: 'Counter 1' }),
      request(app.getHttpServer())
        .post('/api/queue/call-next')
        .set('Authorization', `Bearer ${token}`)
        .send({ servicePointId: sp.id, counterName: 'Counter 2' }),
    ]);
    expect([call1.status, call2.status]).toEqual([201, 201]);
    expect(call1.body.id).not.toBe(call2.body.id);

    await request(app.getHttpServer()).patch(`/api/queue/tokens/${c1.body.id}/status`).set('Authorization', `Bearer ${token}`).send({ status: 'COMPLETED' }).expect(200);
    await request(app.getHttpServer()).patch(`/api/queue/tokens/${c2.body.id}/status`).set('Authorization', `Bearer ${token}`).send({ status: 'COMPLETED' }).expect(200);
  }, 15000);
});
