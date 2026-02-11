import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { PatientsService } from './patients.service';
import { PrismaService } from '../database/prisma.service';
import { CacheService } from '../cache/cache.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { QueryPatientsDto } from './dto/query-patients.dto';

const mockPrisma = {
  patient: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

const mockCache = {
  get: jest.fn().mockResolvedValue(null),
  set: jest.fn().mockResolvedValue(undefined),
  invalidatePatientsList: jest.fn().mockResolvedValue(undefined),
  invalidatePatientById: jest.fn().mockResolvedValue(undefined),
  getPatientsListCacheKey: jest.fn((p: number, l: number, s?: string) =>
    s ? `patients:list:${p}:${l}:${s}` : `patients:list:${p}:${l}`,
  ),
  getPatientByIdCacheKey: jest.fn((id: string) => `patients:id:${id}`),
};

describe('PatientsService', () => {
  let service: PatientsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockCache.get.mockResolvedValue(null);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PatientsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: CacheService, useValue: mockCache },
      ],
    }).compile();
    service = module.get(PatientsService);
  });

  describe('create', () => {
    const dto: CreatePatientDto = {
      fullName: 'Maria Silva',
      email: 'maria@example.com',
      dateOfBirth: '1990-05-15',
    };
    const created = {
      id: 'uuid-1',
      ...dto,
      dateOfBirth: new Date(dto.dateOfBirth),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    it('should create a patient and invalidate list cache', async () => {
      mockPrisma.patient.findUnique.mockResolvedValue(null);
      mockPrisma.patient.create.mockResolvedValue(created);
      const result = await service.create(dto);
      expect(result).toEqual(created);
      expect(mockCache.invalidatePatientsList).toHaveBeenCalled();
    });

    it('should throw ConflictException when email already exists', async () => {
      mockPrisma.patient.findUnique.mockResolvedValue({ id: 'existing' });
      await expect(service.create(dto)).rejects.toThrow(ConflictException);
      expect(mockPrisma.patient.create).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return paginated data and cache result', async () => {
      const data = [
        {
          id: '1',
          fullName: 'A',
          email: 'a@x.com',
          dateOfBirth: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      mockPrisma.patient.findMany.mockResolvedValue(data);
      mockPrisma.patient.count.mockResolvedValue(1);
      const query: QueryPatientsDto = { page: 1, limit: 10 };
      const result = await service.findAll(query);
      expect(result.data).toEqual(data);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
      expect(mockCache.set).toHaveBeenCalled();
    });

    it('should return cached result when cache hit', async () => {
      const cached = { data: [], total: 0, page: 1, limit: 10, totalPages: 0 };
      mockCache.get.mockResolvedValue(cached);
      const result = await service.findAll({ page: 1, limit: 10 });
      expect(result).toEqual(cached);
      expect(mockPrisma.patient.findMany).not.toHaveBeenCalled();
    });

    it('should apply search filter when search provided', async () => {
      mockPrisma.patient.findMany.mockResolvedValue([]);
      mockPrisma.patient.count.mockResolvedValue(0);
      await service.findAll({ page: 1, limit: 10, search: 'maria' });
      expect(mockPrisma.patient.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            OR: [
              { fullName: { contains: 'maria', mode: 'insensitive' } },
              { email: { contains: 'maria', mode: 'insensitive' } },
            ],
          },
        }),
      );
    });
  });

  describe('findOne', () => {
    const patient = {
      id: 'uuid-1',
      fullName: 'Maria',
      email: 'maria@x.com',
      dateOfBirth: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    it('should return patient and cache it', async () => {
      mockPrisma.patient.findUnique.mockResolvedValue(patient);
      const result = await service.findOne('uuid-1');
      expect(result).toEqual(patient);
      expect(mockCache.set).toHaveBeenCalled();
    });

    it('should return from cache when hit', async () => {
      mockCache.get.mockResolvedValue(patient);
      const result = await service.findOne('uuid-1');
      expect(result).toEqual(patient);
      expect(mockPrisma.patient.findUnique).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when not found', async () => {
      mockPrisma.patient.findUnique.mockResolvedValue(null);
      await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    const existing = {
      id: 'uuid-1',
      fullName: 'Maria',
      email: 'maria@x.com',
      dateOfBirth: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const updated = { ...existing, fullName: 'Maria Silva' };

    it('should update and invalidate cache', async () => {
      mockCache.get.mockResolvedValue(existing);
      mockPrisma.patient.findUnique.mockResolvedValue(existing);
      mockPrisma.patient.findFirst.mockResolvedValue(null);
      mockPrisma.patient.update.mockResolvedValue(updated);
      const result = await service.update('uuid-1', { fullName: 'Maria Silva' });
      expect(result).toEqual(updated);
      expect(mockCache.invalidatePatientById).toHaveBeenCalledWith('uuid-1');
      expect(mockCache.invalidatePatientsList).toHaveBeenCalled();
    });

    it('should throw ConflictException when new email exists for other patient', async () => {
      mockPrisma.patient.findUnique.mockResolvedValue(existing);
      mockPrisma.patient.findFirst.mockResolvedValue({ id: 'other' });
      await expect(service.update('uuid-1', { email: 'other@x.com' })).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('remove', () => {
    const patient = {
      id: 'uuid-1',
      fullName: 'Maria',
      email: 'maria@x.com',
      dateOfBirth: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    it('should delete and invalidate cache', async () => {
      mockPrisma.patient.findUnique.mockResolvedValue(patient);
      mockPrisma.patient.delete.mockResolvedValue(patient);
      await service.remove('uuid-1');
      expect(mockPrisma.patient.delete).toHaveBeenCalledWith({ where: { id: 'uuid-1' } });
      expect(mockCache.invalidatePatientById).toHaveBeenCalledWith('uuid-1');
      expect(mockCache.invalidatePatientsList).toHaveBeenCalled();
    });

    it('should throw when patient not found', async () => {
      mockPrisma.patient.findUnique.mockResolvedValue(null);
      await expect(service.remove('missing')).rejects.toThrow(NotFoundException);
      expect(mockPrisma.patient.delete).not.toHaveBeenCalled();
    });
  });
});
