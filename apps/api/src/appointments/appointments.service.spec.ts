import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { AppointmentsService } from './appointments.service';
import { PrismaService } from '../database/prisma.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';

const mockPrisma = {
  patient: { findUnique: jest.fn() },
  appointment: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

describe('AppointmentsService', () => {
  let service: AppointmentsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [AppointmentsService, { provide: PrismaService, useValue: mockPrisma }],
    }).compile();
    service = module.get(AppointmentsService);
  });

  describe('create', () => {
    const dto: CreateAppointmentDto = {
      patientId: 'patient-1',
      scheduledAt: '2025-03-01T10:00:00.000Z',
      notes: 'Checkup',
    };

    it('should create appointment when patient exists', async () => {
      mockPrisma.patient.findUnique.mockResolvedValue({ id: 'patient-1' });
      const created = {
        id: 'apt-1',
        patientId: dto.patientId,
        scheduledAt: new Date(dto.scheduledAt),
        status: 'SCHEDULED',
        notes: dto.notes,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockPrisma.appointment.create.mockResolvedValue(created);
      const result = await service.create(dto);
      expect(result).toEqual(created);
    });

    it('should throw when patient not found', async () => {
      mockPrisma.patient.findUnique.mockResolvedValue(null);
      await expect(service.create(dto)).rejects.toThrow(NotFoundException);
    });
  });

  describe('findManyByPatientId', () => {
    it('should return appointments for patient', async () => {
      mockPrisma.patient.findUnique.mockResolvedValue({ id: 'p1' });
      const list = [{ id: 'a1', patientId: 'p1', scheduledAt: new Date(), status: 'SCHEDULED', notes: null, createdAt: new Date(), updatedAt: new Date() }];
      mockPrisma.appointment.findMany.mockResolvedValue(list);
      const result = await service.findManyByPatientId('p1');
      expect(result).toEqual(list);
    });

    it('should throw when patient not found', async () => {
      mockPrisma.patient.findUnique.mockResolvedValue(null);
      await expect(service.findManyByPatientId('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('findOne', () => {
    it('should return appointment with patient', async () => {
      const apt = { id: 'a1', patientId: 'p1', patient: {}, scheduledAt: new Date(), status: 'SCHEDULED', notes: null, createdAt: new Date(), updatedAt: new Date() };
      mockPrisma.appointment.findUnique.mockResolvedValue(apt);
      const result = await service.findOne('a1');
      expect(result).toEqual(apt);
    });

    it('should throw when not found', async () => {
      mockPrisma.appointment.findUnique.mockResolvedValue(null);
      await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    const existing = { id: 'a1', patientId: 'p1', scheduledAt: new Date(), status: 'SCHEDULED', notes: null, createdAt: new Date(), updatedAt: new Date(), patient: {} };
    const updated = { ...existing, status: 'COMPLETED' as const, notes: 'Done' };

    it('should update appointment', async () => {
      mockPrisma.appointment.findUnique.mockResolvedValue(existing);
      mockPrisma.appointment.update.mockResolvedValue(updated);
      const result = await service.update('a1', { status: 'COMPLETED', notes: 'Done' });
      expect(result).toEqual(updated);
      expect(mockPrisma.appointment.update).toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should delete appointment', async () => {
      mockPrisma.appointment.findUnique.mockResolvedValue({ id: 'a1' });
      mockPrisma.appointment.delete.mockResolvedValue({ id: 'a1' });
      await service.remove('a1');
      expect(mockPrisma.appointment.delete).toHaveBeenCalledWith({ where: { id: 'a1' } });
    });
  });
});
