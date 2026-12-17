import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function kindOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'number' && Number.isInteger(value)) return 'integer';
  return typeof value;
}

function matchesType(value, expected) {
  const actual = kindOf(value);
  if (expected === 'number') return actual === 'number' || actual === 'integer';
  return actual === expected;
}

function resolveRef(ref, rootSchema) {
  if (!ref.startsWith('#/')) throw new Error(`Unsupported $ref: ${ref}`);
  return ref.slice(2).split('/').reduce((node, key) => node?.[key], rootSchema);
}

/**
 * Validate a JSON value against the subset of JSON Schema used by report.schema.json.
 * This keeps the project dependency-free while making schema drift visible in CI.
 *
 * @param {unknown} value
 * @param {object} schema
 * @param {{ root?: object, path?: string, errors?: string[] }} state
 * @returns {string[]}
 */
export function validateInstance(value, schema, state = {}) {
  const root = state.root ?? schema;
  const currentPath = state.path ?? '$';
  const errors = state.errors ?? [];

  if (schema.$ref) {
    return validateInstance(value, resolveRef(schema.$ref, root), { ...state, root });
  }

  if ('const' in schema && JSON.stringify(value) !== JSON.stringify(schema.const)) {
    errors.push(`${currentPath}: expected ${JSON.stringify(schema.const)}, got ${JSON.stringify(value)}`);
    return errors;
  }

  if (schema.enum && !schema.enum.some(item => JSON.stringify(item) === JSON.stringify(value))) {
    errors.push(`${currentPath}: value ${JSON.stringify(value)} is not one of ${JSON.stringify(schema.enum)}`);
    return errors;
  }

  if (schema.type) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some(type => matchesType(value, type))) {
      errors.push(`${currentPath}: expected type ${types.join('|')}, got ${kindOf(value)}`);
      return errors;
    }
  }

  if (typeof value === 'number') {
    if (typeof schema.minimum === 'number' && value < schema.minimum) errors.push(`${currentPath}: below minimum ${schema.minimum}`);
    if (typeof schema.maximum === 'number' && value > schema.maximum) errors.push(`${currentPath}: above maximum ${schema.maximum}`);
  }

  if (typeof value === 'string') {
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) errors.push(`${currentPath}: does not match ${schema.pattern}`);
    if (schema.format === 'date-time' && Number.isNaN(Date.parse(value))) errors.push(`${currentPath}: invalid date-time`);
  }

  if (Array.isArray(value) && schema.items) {
    value.forEach((item, index) => validateInstance(item, schema.items, {
      ...state,
      root,
      path: `${currentPath}[${index}]`,
      errors,
    }));
  }

  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const requiredKey of schema.required ?? []) {
      if (!(requiredKey in value)) errors.push(`${currentPath}: missing required property "${requiredKey}"`);
    }
    for (const [key, child] of Object.entries(value)) {
      if (schema.properties?.[key]) {
        validateInstance(child, schema.properties[key], { ...state, root, path: `${currentPath}.${key}`, errors });
      } else if (schema.additionalProperties === false) {
        errors.push(`${currentPath}: unexpected property "${key}"`);
      } else if (schema.additionalProperties && typeof schema.additionalProperties === 'object') {
        validateInstance(child, schema.additionalProperties, { ...state, root, path: `${currentPath}.${key}`, errors });
      }
    }
  }

  return errors;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const schemaPath = path.join(root, 'schema', 'report.schema.json');
  const targetPath = path.resolve(process.argv[2] ?? path.join(root, 'examples', 'demo-output', 'report.json'));
  const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
  const target = JSON.parse(fs.readFileSync(targetPath, 'utf8'));
  const errors = validateInstance(target, schema);
  if (errors.length > 0) {
    console.error(`schema validation failed for ${path.relative(root, targetPath)}:`);
    for (const error of errors.slice(0, 30)) console.error(`  - ${error}`);
    process.exit(1);
  }
  console.log(`schema ok (${path.relative(root, targetPath)})`);
}
