import { registerDecorator, ValidationOptions } from 'class-validator';
import { normalizeHttpsUrl } from '../utils/safe-url';

/**
 * Valida URL pela regra de normalizeHttpsUrl (so https seguro). Campo opcional
 * continua precisando de @IsOptional/@ValidateIf; o valor gravado deve ser o
 * normalizado, obtido no service.
 */
export function IsSafeHttpsUrl(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isSafeHttpsUrl',
      target: object.constructor,
      propertyName,
      options: { message: 'common.invalid_url', ...validationOptions },
      validator: {
        validate(value: unknown) {
          return normalizeHttpsUrl(value) !== null;
        },
      },
    });
  };
}
