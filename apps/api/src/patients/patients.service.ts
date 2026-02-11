import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CacheService } from '../cache/cache.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { QueryPatientsDto } from './dto/query-patients.dto';
import { Patient } from '@prisma/client';

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

@Injectable()
export class PatientsService {
  private readonly CACHE_TTL = 30;

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  async create(dto: CreatePatientDto): Promise<Patient> {
    const existing = await this.prisma.patient.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Patient with this email already exists');
    const patient = await this.prisma.patient.create({
      data: {
        fullName: dto.fullName,
        email: dto.email,
        dateOfBirth: new Date(dto.dateOfBirth),
      },
    });
    await this.cache.invalidatePatientsList();
    return patient;
  }

  async findAll(query: QueryPatientsDto): Promise<PaginatedResult<Patient>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const search = query.search?.trim();

    const cacheKey = this.cache.getPatientsListCacheKey(page, limit, search);
    const cached = await this.cache.get<PaginatedResult<Patient>>(cacheKey);
    if (cached) return cached;

    const where = search
      ? {
          OR: [
            { fullName: { contains: search, mode: 'insensitive' as const } },
            { email: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [data, total] = await Promise.all([
      this.prisma.patient.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.patient.count({ where }),
    ]);

    const result: PaginatedResult<Patient> = {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
    await this.cache.set(cacheKey, result, this.CACHE_TTL);
    return result;
  }

  async findOne(id: string): Promise<Patient> {
    const cacheKey = this.cache.getPatientByIdCacheKey(id);
    const cached = await this.cache.get<Patient>(cacheKey);
    if (cached) return cached;

    const patient = await this.prisma.patient.findUnique({ where: { id } });
    if (!patient) throw new NotFoundException('Patient not found');
    await this.cache.set(cacheKey, patient, this.CACHE_TTL);
    return patient;
  }

  async update(id: string, dto: UpdatePatientDto): Promise<Patient> {
    await this.findOne(id);
    if (dto.email) {
      const existing = await this.prisma.patient.findFirst({
        where: { email: dto.email, NOT: { id } },
      });
      if (existing) throw new ConflictException('Patient with this email already exists');
    }
    const patient = await this.prisma.patient.update({
      where: { id },
      data: {
        ...(dto.fullName != null && { fullName: dto.fullName }),
        ...(dto.email != null && { email: dto.email }),
        ...(dto.dateOfBirth != null && { dateOfBirth: new Date(dto.dateOfBirth) }),
      },
    });
    await this.cache.invalidatePatientById(id);
    await this.cache.invalidatePatientsList();
    return patient;
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.prisma.patient.delete({ where: { id } });
    await this.cache.invalidatePatientById(id);
    await this.cache.invalidatePatientsList();
  }
}
