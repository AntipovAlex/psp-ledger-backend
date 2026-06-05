import {
  IsEmail,
  IsNotEmpty,
  IsNumber,
  IsString,
  MinLength,
} from 'class-validator';
import type { ValidationOptions } from 'class-validator';

export function IsStr(options?: ValidationOptions): PropertyDecorator {
  return IsString(options);
}

export function IsNum(): PropertyDecorator {
  return IsNumber();
}

export function IsEmailField(): PropertyDecorator {
  return IsEmail();
}

export function IsRequired(options?: ValidationOptions): PropertyDecorator {
  return IsNotEmpty(options);
}

export function MinStrLen(
  min: number,
  options?: ValidationOptions,
): PropertyDecorator {
  return MinLength(min, options);
}
