import { plainToInstance } from 'class-transformer';
import { validate, ValidationError } from 'class-validator';

export type DtoConstructor<T extends object = object> = new () => T;

export interface TransformAndValidateResult<T extends object> {
  dto: T;
  errorMessages: string[];
}

function collectValidationMessages(errors: ValidationError[]): string[] {
  return errors.flatMap((error) => Object.values(error.constraints ?? {}));
}

export async function transformAndValidate<T extends object>(
  dtoClass: DtoConstructor<T>,
  plain: object,
): Promise<TransformAndValidateResult<T>> {
  const dto: T = plainToInstance(dtoClass, plain);
  const errors: ValidationError[] = await validate(dto);

  return { dto, errorMessages: collectValidationMessages(errors) };
}
