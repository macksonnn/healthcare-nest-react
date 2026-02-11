import { Test, TestingModule } from '@nestjs/testing';
import { PatientsController } from './patients.controller';
import { PatientsService } from './patients.service';
import { AppointmentsService } from '../appointments/appointments.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { ThrottlerGuard } from '@nestjs/throttler';

const mockPatientsService = {
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};
const mockAppointmentsService = { findManyByPatientId: jest.fn() };

describe('PatientsController', () => {
  let controller: PatientsController;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PatientsController],
      providers: [
        { provide: PatientsService, useValue: mockPatientsService },
        { provide: AppointmentsService, useValue: mockAppointmentsService },
      ],
    })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(PatientsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('create should call service.create', async () => {
    const dto: CreatePatientDto = {
      fullName: 'Test',
      email: 'test@x.com',
      dateOfBirth: '1990-01-01',
    };
    mockPatientsService.create.mockResolvedValue({ id: '1', ...dto });
    await controller.create(dto);
    expect(mockPatientsService.create).toHaveBeenCalledWith(dto);
  });

  it('findAll should call service.findAll', async () => {
    mockPatientsService.findAll.mockResolvedValue({ data: [], total: 0, page: 1, limit: 10, totalPages: 0 });
    await controller.findAll({});
    expect(mockPatientsService.findAll).toHaveBeenCalled();
  });

  it('findOne should call service.findOne', async () => {
    mockPatientsService.findOne.mockResolvedValue({ id: '1', fullName: 'T', email: 't@x.com', dateOfBirth: new Date(), createdAt: new Date(), updatedAt: new Date() });
    await controller.findOne('1');
    expect(mockPatientsService.findOne).toHaveBeenCalledWith('1');
  });

  it('update should call service.update', async () => {
    const dto: UpdatePatientDto = { fullName: 'Updated' };
    mockPatientsService.update.mockResolvedValue({ id: '1', fullName: 'Updated', email: 't@x.com', dateOfBirth: new Date(), createdAt: new Date(), updatedAt: new Date() });
    await controller.update('1', dto);
    expect(mockPatientsService.update).toHaveBeenCalledWith('1', dto);
  });

  it('remove should call service.remove', async () => {
    mockPatientsService.remove.mockResolvedValue(undefined);
    await controller.remove('1');
    expect(mockPatientsService.remove).toHaveBeenCalledWith('1');
  });

  it('getAppointments should call appointmentsService.findManyByPatientId', async () => {
    mockAppointmentsService.findManyByPatientId.mockResolvedValue([]);
    await controller.getAppointments('1');
    expect(mockAppointmentsService.findManyByPatientId).toHaveBeenCalledWith('1');
  });
});
