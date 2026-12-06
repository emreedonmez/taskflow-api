import { transaction } from '../../src/config/database.js';
import { employeeRepository } from '../../src/repositories/employees.js';
import { projectRepository } from '../../src/repositories/projects.js';
import { taskRepository } from '../../src/repositories/tasks.js';

const employees = [
  ['Musa', 'Kaya', 'Platform', 'Backend Developer'],
  ['Ada', 'Aral', 'Platform', 'Software Architect'],
  ['Selin', 'Aydın', 'Quality', 'QA Engineer'],
  ['Kerem', 'Deniz', 'Operations', 'Site Reliability Engineer'],
  ['Ece', 'Güneş', 'Product', 'Product Analyst'],
  ['Arda', 'Yalın', 'Operations', 'Release Engineer'],
];

const projects = [
  ['Customer Portal', 'Refresh the customer onboarding workflow.', 'active'],
  ['Inventory API', 'Consolidate product and availability data.', 'active'],
  ['Release Automation', 'Prepare repeatable, observable releases.', 'planned'],
  ['Legacy Onboarding', 'Retired onboarding service retained for records.', 'archived'],
];

const titles = [
  'Design account overview',
  'Implement backend onboarding',
  'Review portal error states',
  'Document customer import',
  'Add account transition tests',
  'Check notification retry behavior',
  'Create catalog schema',
  'Measure availability query time',
  'Write SKU normalization rules',
  'Add inventory API pagination',
  'Test reserve-and-release flow',
  'Document snapshot import',
  'Plan staging rollout',
  'Draft rollback procedure',
  'Review release permissions',
  'Validate the artifact manifest',
  'Add health probe',
  'Document versioning policy',
  'Archive former onboarding schema',
  'Export onboarding runbook',
  'Verify archived metrics',
  'Review service incident notes',
  'Document maintenance handover',
  'Triage integration feedback',
];

const statuses = ['pending', 'in_progress', 'completed'];
const priorities = ['low', 'medium', 'high', 'urgent'];
const emailNames = [
  'musa.kaya',
  'ada.aral',
  'selin.aydin',
  'kerem.deniz',
  'ece.gunes',
  'arda.yalin',
];
const createdAt = '2026-01-05T09:00:00.000Z';
const changedAt = '2026-01-12T15:00:00.000Z';

function demoId(group, number) {
  return `8000000${group}-0000-4000-8000-${String(number).padStart(12, '0')}`;
}

export function seedDemo(db) {
  return transaction(db, () => {
    const name = 'taskflow-demo-v1';
    if (db.prepare('SELECT 1 FROM seed_runs WHERE name = ?').get(name)) return null;

    const employeeRepo = employeeRepository(db);
    const projectRepo = projectRepository(db);
    const taskRepo = taskRepository(db);
    const timestamps = { createdAt, updatedAt: createdAt };

    employees.forEach(([firstName, lastName, department, jobTitle], index) => {
      const isActive = index !== employees.length - 1;
      employeeRepo.insert({
        ...timestamps,
        id: demoId(1, index + 1),
        firstName,
        lastName,
        email: `${emailNames[index]}@example.com`,
        department,
        jobTitle,
        isActive,
        updatedAt: isActive ? createdAt : changedAt,
      });
    });

    projects.forEach(([name, description, status], index) => {
      projectRepo.insert({
        ...timestamps,
        id: demoId(2, index + 1),
        name,
        description,
        status,
        startDate: status === 'planned' ? null : createdAt,
        dueDate: null,
        updatedAt: status === 'archived' ? changedAt : createdAt,
      });
    });

    titles.forEach((title, index) => {
      const number = index + 1;
      const status = statuses[index % statuses.length];
      const priority = priorities[index % priorities.length];
      const projectIndex = Math.floor(index / 6);
      const projectId = index >= 22 ? null : demoId(2, projectIndex + 1);
      const assigneeId =
        index % 5 === 0 ? null : demoId(1, ((index + projectIndex) % employees.length) + 1);
      const dueDate = [null, '2026-01-20T23:59:59.999Z', '2034-12-15T23:59:59.999Z'][
        Math.floor(index / 2) % 3
      ];
      const id = demoId(3, number);

      taskRepo.insert({
        id,
        title,
        description: 'Demonstration task for the TaskFlow software team.',
        status,
        priority,
        projectId,
        assigneeId,
        dueDate,
        completedAt: status === 'completed' ? changedAt : null,
        createdAt,
        updatedAt: status === 'pending' ? createdAt : changedAt,
      });

      const events = [
        ['status_changed', null, 'pending', createdAt],
        ['priority_changed', null, priority, createdAt],
      ];
      if (assigneeId) events.push(['assignee_changed', null, assigneeId, createdAt]);
      if (status !== 'pending') events.push(['status_changed', 'pending', status, changedAt]);
      events.forEach(([action, previousValue, newValue, at], eventIndex) => {
        taskRepo.addActivity({
          id: demoId(4, number * 10 + eventIndex),
          taskId: id,
          action,
          previousValue,
          newValue,
          createdAt: at,
        });
      });
    });

    db.prepare('INSERT INTO seed_runs (name) VALUES (?)').run(name);
    return { employees: employees.length, projects: projects.length, tasks: titles.length };
  });
}
