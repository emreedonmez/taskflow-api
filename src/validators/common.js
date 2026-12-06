import { z } from 'zod';

export const id = z.uuid().transform((value) => value.toLowerCase());
export const idParams = z.strictObject({ id });

const text = z
  .string()
  .trim()
  .refine(
    (value) => value.isWellFormed() && !value.includes('\0'),
    'Use valid Unicode text without null characters.',
  );

export const requiredText = (max) => text.min(1).max(max);
export const description = text.max(2000);

const timestamp = z.iso
  .datetime({ offset: true })
  .regex(
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/,
    'Use an ISO 8601 timestamp with seconds and a time zone.',
  );

export function calendarDate(time = '23:59:59.999Z') {
  return z.union([z.iso.date(), timestamp]).transform((value, context) => {
    const instant = new Date(value.length === 10 ? `${value}T${time}` : value);
    if (
      !Number.isFinite(instant.valueOf()) ||
      instant.getUTCFullYear() < 0 ||
      instant.getUTCFullYear() > 9999
    ) {
      context.addIssue({
        code: 'custom',
        message: 'The date must have a valid four-digit UTC year.',
      });
      return z.NEVER;
    }
    return instant.toISOString();
  });
}

function queryInteger(max) {
  return z
    .string()
    .regex(/^[1-9]\d*$/, 'Use a positive whole number.')
    .transform(Number)
    .pipe(z.number().int().min(1).max(max));
}

export const pageQuery = z.strictObject({
  page: queryInteger(1_000_000).default(1),
  limit: queryInteger(100).default(20),
});

export function nonEmpty(schema) {
  return schema.refine(
    (body) => Object.keys(body).length > 0,
    'Send at least one editable property.',
  );
}
