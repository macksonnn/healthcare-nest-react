import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { CacheService } from '../src/cache/cache.service';

describe('Patients (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let cache: CacheService;
  let createdPatientId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    prisma = moduleFixture.get(PrismaService);
    cache = moduleFixture.get(CacheService);

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    if (createdPatientId) {
      await prisma.patient.deleteMany({ where: { id: createdPatientId } }).catch(() => {});
    }
    await app.close();
  });

  describe('CRUD', () => {
    it('POST /patients - creates a patient', async () => {
      const res = await request(app.getHttpServer())
        .post('/patients')
        .send({
          fullName: 'E2E Patient',
          email: 'e2e-patient@example.com',
          dateOfBirth: '1985-01-20',
        })
        .expect(201);
      expect(res.body.id).toBeDefined();
      expect(res.body.fullName).toBe('E2E Patient');
      expect(res.body.email).toBe('e2e-patient@example.com');
      createdPatientId = res.body.id;
    });

    it('GET /patients - list paginated (cache on second call)', async () => {
      const first = await request(app.getHttpServer())
        .get('/patients?page=1&limit=5')
        .expect(200);
      expect(Array.isArray(first.body.data)).toBe(true);
      expect(first.body.total).toBeGreaterThanOrEqual(0);
      expect(first.body.page).toBe(1);
      expect(first.body.limit).toBe(5);

      const second = await request(app.getHttpServer())
        .get('/patients?page=1&limit=5')
        .expect(200);
      expect(second.body.data).toEqual(first.body.data);
    });

    it('GET /patients/:id - get one', async () => {
      const res = await request(app.getHttpServer())
        .get(`/patients/${createdPatientId}`)
        .expect(200);
      expect(res.body.id).toBe(createdPatientId);
      expect(res.body.fullName).toBe('E2E Patient');
    });

    it('GET /patients/:id - 404 when not found', async () => {
      await request(app.getHttpServer())
        .get('/patients/00000000-0000-0000-0000-000000000000')
        .expect(404);
    });

    it('PUT /patients/:id - update and invalidate cache', async () => {
      const res = await request(app.getHttpServer())
        .put(`/patients/${createdPatientId}`)
        .send({ fullName: 'E2E Patient Updated' })
        .expect(200);
      expect(res.body.fullName).toBe('E2E Patient Updated');

      const getRes = await request(app.getHttpServer())
        .get(`/patients/${createdPatientId}`)
        .expect(200);
      expect(getRes.body.fullName).toBe('E2E Patient Updated');
    });

    it('DELETE /patients/:id', async () => {
      await request(app.getHttpServer()).delete(`/patients/${createdPatientId}`).expect(200);
      await request(app.getHttpServer()).get(`/patients/${createdPatientId}`).expect(404);
      createdPatientId = '';
    });
  });

  describe('validation', () => {
    it('POST /patients - 400 when invalid body', async () => {
      await request(app.getHttpServer())
        .post('/patients')
        .send({ fullName: 'A', email: 'invalid-email', dateOfBirth: 'not-a-date' })
        .expect(400);
    });
  });
});
