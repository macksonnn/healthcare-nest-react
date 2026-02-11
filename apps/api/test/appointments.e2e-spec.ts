import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';

describe('Appointments (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let patientId: string;
  let appointmentId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    prisma = moduleFixture.get(PrismaService);

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    const patient = await prisma.patient.create({
      data: {
        fullName: 'Appointment Test Patient',
        email: 'apt-test@example.com',
        dateOfBirth: new Date('1980-01-01'),
      },
    });
    patientId = patient.id;
  });

  afterAll(async () => {
    if (appointmentId) await prisma.appointment.deleteMany({ where: { id: appointmentId } }).catch(() => {});
    if (patientId) await prisma.patient.deleteMany({ where: { id: patientId } }).catch(() => {});
    await app.close();
  });

  it('POST /appointments - creates appointment', async () => {
    const res = await request(app.getHttpServer())
      .post('/appointments')
      .send({
        patientId,
        scheduledAt: '2025-06-15T14:00:00.000Z',
        status: 'SCHEDULED',
        notes: 'Annual checkup',
      })
      .expect(201);
    expect(res.body.id).toBeDefined();
    expect(res.body.patientId).toBe(patientId);
    expect(res.body.status).toBe('SCHEDULED');
    appointmentId = res.body.id;
  });

  it('GET /patients/:id/appointments - list by patient', async () => {
    const res = await request(app.getHttpServer())
      .get(`/patients/${patientId}/appointments`)
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
    expect(res.body[0].id).toBe(appointmentId);
  });

  it('GET /appointments/:id - get one', async () => {
    const res = await request(app.getHttpServer()).get(`/appointments/${appointmentId}`).expect(200);
    expect(res.body.id).toBe(appointmentId);
    expect(res.body.patient).toBeDefined();
  });

  it('PUT /appointments/:id - update', async () => {
    const res = await request(app.getHttpServer())
      .put(`/appointments/${appointmentId}`)
      .send({ status: 'COMPLETED', notes: 'Done' })
      .expect(200);
    expect(res.body.status).toBe('COMPLETED');
    expect(res.body.notes).toBe('Done');
  });

  it('DELETE /appointments/:id', async () => {
    await request(app.getHttpServer()).delete(`/appointments/${appointmentId}`).expect(200);
    await request(app.getHttpServer()).get(`/appointments/${appointmentId}`).expect(404);
  });
});
