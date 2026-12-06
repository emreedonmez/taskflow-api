import { z } from 'zod';
import { calendarDate, description, nonEmpty, requiredText } from './common.js';

export const projectBody = z.strictObject({
  name: requiredText(160),
  description: description.optional(),
  status: z.enum(['planned', 'active', 'completed', 'archived']).optional(),
  startDate: calendarDate('00:00:00.000Z').nullable().optional(),
  dueDate: calendarDate().nullable().optional(),
});

export const projectPatch = nonEmpty(projectBody.partial());
