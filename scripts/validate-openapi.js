import { readFileSync } from 'node:fs';
import SwaggerParser from '@apidevtools/swagger-parser';
import { parse } from 'yaml';

const document = parse(readFileSync(new URL('../docs/openapi.yaml', import.meta.url), 'utf8'));
if (!document.openapi?.startsWith('3.1.')) throw new Error('TaskFlow requires OpenAPI 3.1.');

const validated = await SwaggerParser.validate(document, { resolve: { external: false } });
const operations = Object.values(validated.paths)
  .flatMap(Object.entries)
  .filter(([method]) => ['get', 'post', 'put', 'patch', 'delete'].includes(method));
const ids = new Set(operations.map(([, operation]) => operation.operationId));
if (ids.has(undefined) || ids.size !== operations.length)
  throw new Error('Operation IDs must be present and unique.');

console.log(`OpenAPI ${validated.openapi} is valid (${operations.length} operations).`);
