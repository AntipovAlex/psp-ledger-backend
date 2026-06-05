import { ConsoleLogger, Injectable, LogLevel, Scope } from '@nestjs/common';
import { getCorrelationId } from '../correlation/correlation.context';

@Injectable({ scope: Scope.TRANSIENT })
export class AppLoggerService extends ConsoleLogger {
  private prefixCorrelation(message: unknown): string {
    const correlationId = getCorrelationId();
    const text =
      typeof message === 'string' ? message : JSON.stringify(message);

    return correlationId ? `[correlationId=${correlationId}] ${text}` : text;
  }

  log(message: unknown, context?: string): void {
    super.log(this.prefixCorrelation(message), context ?? this.context);
  }

  error(message: unknown, stack?: string, context?: string): void {
    super.error(
      this.prefixCorrelation(message),
      stack,
      context ?? this.context,
    );
  }

  warn(message: unknown, context?: string): void {
    super.warn(this.prefixCorrelation(message), context ?? this.context);
  }

  debug(message: unknown, context?: string): void {
    super.debug(this.prefixCorrelation(message), context ?? this.context);
  }

  verbose(message: unknown, context?: string): void {
    super.verbose(this.prefixCorrelation(message), context ?? this.context);
  }

  fatal(message: unknown, context?: string): void {
    super.fatal(this.prefixCorrelation(message), context ?? this.context);
  }

  setLogLevels(levels: LogLevel[]): void {
    super.setLogLevels(levels);
  }
}
