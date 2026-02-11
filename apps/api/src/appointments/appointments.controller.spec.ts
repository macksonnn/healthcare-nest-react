import { Test, TestingModule } from '@nestjs/testing';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { ThrottlerGuard } from '@nestjs/throttler';

const mockAppointmentsService = {
  create: jest.fn(),
  findOne: jest.fn(),
  findManyByPatientId: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

describe('AppointmentsController', () => {
  let controller: AppointmentsController;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AppointmentsController],
      providers: [{ provide: AppointmentsService, useValue: mockAppointmentsService }],
    })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(AppointmentsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('create should call service.create', async () => {
    const dto: CreateAppointmentDto = {
      patientId: 'p1',
      scheduledAt: '2025-03-01T10:00:00.000Z',
    };
    mockAppointmentsService.create.mockResolvedValue({ id: 'a1', ...dto });
    await controller.create(dto);
    expect(mockAppointmentsService.create).toHaveBeenCalledWith(dto);
  });

  it('findOne should call service.findOne', async () => {
    mockAppointmentsService.findOne.mockResolvedValue({ id: 'a1' });
    await controller.findOne('a1');
    expect(mockAppointmentsService.findOne).toHaveBeenCalledWith('a1');
  });

  it('update should call service.update', async () => {
    mockAppointmentsService.update.mockResolvedValue({ id: 'a1', status: 'COMPLETED' });
    await controller.update('a1', { status: 'COMPLETED' });
    expect(mockAppointmentsService.update).toHaveBeenCalledWith('a1', { status: 'COMPLETED' });
  });

  it('remove should call service.remove', async () => {
    mockAppointmentsService.remove.mockResolvedValue(undefined);
    await controller.remove('a1');
    expect(mockAppointmentsService.remove).toHaveBeenCalledWith('a1');
  });
});
