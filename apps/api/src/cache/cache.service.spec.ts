import { Test, TestingModule } from '@nestjs/testing';
import { CacheService } from './cache.service';

const mockRedis = {
  get: jest.fn().mockResolvedValue(null),
  setex: jest.fn().mockResolvedValue('OK'),
  del: jest.fn().mockResolvedValue(1),
  keys: jest.fn().mockResolvedValue([]),
  incr: jest.fn().mockResolvedValue(1),
  pexpire: jest.fn().mockResolvedValue(1),
  pttl: jest.fn().mockResolvedValue(60000),
  quit: jest.fn().mockResolvedValue(undefined),
};

jest.mock('ioredis', () => ({ __esModule: true, default: jest.fn(() => mockRedis) }));

describe('CacheService', () => {
  let service: CacheService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [CacheService],
    }).compile();
    service = module.get(CacheService);
  });

  afterEach(async () => {
    await service.onModuleDestroy?.();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should have get, set, del, delByPattern methods', () => {
    expect(service.get).toBeDefined();
    expect(service.set).toBeDefined();
    expect(service.del).toBeDefined();
    expect(service.delByPattern).toBeDefined();
  });

  describe('get', () => {
    it('should return null when key does not exist', async () => {
      mockRedis.get.mockResolvedValue(null);
      const result = await service.get('missing');
      expect(result).toBeNull();
    });

    it('should return parsed JSON when key exists', async () => {
      mockRedis.get.mockResolvedValue(JSON.stringify({ foo: 'bar' }));
      const result = await service.get<{ foo: string }>('key');
      expect(result).toEqual({ foo: 'bar' });
    });

    it('should return raw string when value is not valid JSON', async () => {
      mockRedis.get.mockResolvedValue('not-json');
      const result = await service.get<string>('key');
      expect(result).toBe('not-json');
    });
  });

  describe('set', () => {
    it('should call setex with serialized value and ttl', async () => {
      await service.set('key', { a: 1 }, 30);
      expect(mockRedis.setex).toHaveBeenCalledWith('key', 30, JSON.stringify({ a: 1 }));
    });

    it('should pass string value without JSON.stringify', async () => {
      await service.set('key', 'plain', 10);
      expect(mockRedis.setex).toHaveBeenCalledWith('key', 10, 'plain');
    });
  });

  describe('del', () => {
    it('should call redis del', async () => {
      await service.del('key');
      expect(mockRedis.del).toHaveBeenCalledWith('key');
    });
  });

  describe('delByPattern', () => {
    it('should delete all keys matching pattern', async () => {
      mockRedis.keys.mockResolvedValue(['patients:list:page:1', 'patients:list:page:2']);
      await service.delByPattern('patients:list:*');
      expect(mockRedis.del).toHaveBeenCalledWith('patients:list:page:1', 'patients:list:page:2');
    });

    it('should not call del when no keys match', async () => {
      mockRedis.keys.mockResolvedValue([]);
      await service.delByPattern('empty:*');
      expect(mockRedis.del).not.toHaveBeenCalled();
    });
  });

  describe('cache invalidation', () => {
    it('getPatientsListCacheKey should include page, limit and optional search', () => {
      expect(service.getPatientsListCacheKey(1, 10)).toBe('patients:list:page:1:limit:10');
      expect(service.getPatientsListCacheKey(2, 20, 'john')).toBe(
        'patients:list:page:2:limit:20:search:john',
      );
    });

    it('invalidatePatientsList should call delByPattern with patients:list:*', async () => {
      await service.invalidatePatientsList();
      expect(mockRedis.keys).toHaveBeenCalledWith('patients:list:*');
    });

    it('getPatientByIdCacheKey should return patients:id:id', () => {
      expect(service.getPatientByIdCacheKey('abc')).toBe('patients:id:abc');
    });

    it('invalidatePatientById should call del with correct key', async () => {
      await service.invalidatePatientById('xyz');
      expect(mockRedis.del).toHaveBeenCalledWith('patients:id:xyz');
    });
  });
});
