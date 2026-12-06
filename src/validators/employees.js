import { z } from 'zod';
import { nonEmpty, requiredText } from './common.js';

export const employeeBody = z.strictObject({
  firstName: requiredText(80),
  lastName: requiredText(80),
  email: z
    .string()
    .trim()
    .max(254)
    .pipe(z.email())
    .transform((email) => email.toLowerCase()),
  department: requiredText(120),
  jobTitle: requiredText(120),
  isActive: z.boolean().optional(),
});

export const employeePatch = nonEmpty(employeeBody.partial());
