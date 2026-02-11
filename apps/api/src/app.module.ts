import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { DatabaseModule } from './database/database.module';
import { CacheModule } from './cache/cache.module';
import { HealthModule } from './health/health.module';
import { PatientsModule } from './patients/patients.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { RedisThrottlerStorage } from './throttler/redis-throttler.storage';

const throttleTtl = parseInt(process.env.THROTTLE_TTL ?? '60', 10) * 1000;
const throttleLimit = parseInt(process.env.THROTTLE_LIMIT ?? '60', 10);

@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [{ name: 'short', ttl: throttleTtl, limit: throttleLimit }],
      storage: new RedisThrottlerStorage(),
    }),
    DatabaseModule,
    CacheModule,
    HealthModule,
    PatientsModule,
    AppointmentsModule,
  ],
})
export class AppModule {}
