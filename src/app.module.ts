import { Module } from '@nestjs/common';
import { CallbackModule } from './callback/callback.module';
import { CorrelationModule } from './common/correlation/correlation.module';
import { LoggingModule } from './common/logging/logging.module';
import { IdentityModule } from './identity/identity.module';
import { PersistenceModule } from './persistence/persistence.module';

@Module({
  imports: [
    LoggingModule,
    CorrelationModule,
    PersistenceModule,
    IdentityModule,
    CallbackModule,
  ],
})
export class AppModule {}
