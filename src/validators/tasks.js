import { z } from 'zod';
import { calendarDate, description, id, nonEmpty, pageQuery, requiredText } from './common.js';

export const taskStatus = z.enum(['pending', 'in_progress', 'completed']);
const taskPriority = z.enum(['low', 'medium', 'high', 'urgent']);
const assigneeName = requiredText(161);

const assignment = {
  assigneeId: id.nullable().optional(),
  assignee: assigneeName.optional(),
};
export const taskFields = z.strictObject({
  title: requiredText(160),
  description: description.optional(),
  status: taskStatus.optional(),
  priority: taskPriority.optional(),
  projectId: id.nullable().optional(),
  dueDate: calendarDate().nullable().optional(),
  ...assignment,
});

function oneAssignee(body) {
  return body.assigneeId === undefined || body.assignee === undefined;
}

const assignmentMessage = 'Use either assigneeId or assignee.';
export const taskBody = taskFields.refine(oneAssignee, assignmentMessage);
export const taskPatch = nonEmpty(taskFields.partial()).refine(oneAssignee, assignmentMessage);
export const statusPatch = z.strictObject({ status: taskStatus });
export const assigneePatch = nonEmpty(z.strictObject(assignment)).refine(
  oneAssignee,
  assignmentMessage,
);
export const assigneeParams = z.strictObject({ name: assigneeName });

export const taskOrderQuery = pageQuery.extend({
  sort: z
    .enum(['createdAt', 'updatedAt', 'dueDate', 'completedAt', 'title', 'status', 'priority'])
    .default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

const keyword = requiredText(160);
const taskFilters = taskOrderQuery.extend({
  status: taskStatus.optional(),
  priority: taskPriority.optional(),
  projectId: id.optional(),
  assigneeId: id.optional(),
  keyword: keyword.optional(),
  dueBefore: calendarDate().optional(),
  dueAfter: calendarDate('00:00:00.000Z').optional(),
  overdue: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
});

function withDateBounds(schema) {
  return schema.refine(
    ({ dueAfter, dueBefore }) => !dueAfter || !dueBefore || dueAfter <= dueBefore,
    { path: ['dueBefore'], message: 'dueBefore must be on or after dueAfter.' },
  );
}

export const taskQuery = withDateBounds(taskFilters);
export const taskSearchQuery = withDateBounds(taskFilters.extend({ keyword }));
export const assigneeTaskQuery = withDateBounds(taskFilters.omit({ assigneeId: true }));
export const projectTaskQuery = withDateBounds(taskFilters.omit({ projectId: true }));
