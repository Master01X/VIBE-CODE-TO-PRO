export interface ModelField {
  name: string;
  type: string;
  primaryKey: boolean;
  notNull: boolean;
  unique: boolean;
  reference: { table: string; field: string } | null;
}

export interface ModelEntity {
  name: string;
  fields: ModelField[];
}

export interface DataModelResult {
  entities: ModelEntity[];
  result: string;
  errors: string[];
  schemaSql: string;
  sql: string;
}

export const parseDataModel = (source: string): DataModelResult => {
  const identifier = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
  const allowedTypes = new Set(['TEXT', 'INTEGER', 'REAL', 'BOOLEAN', 'DATE', 'DATETIME']);
  const entities: ModelEntity[] = [];
  const errors: string[] = [];
  const tableNames = new Set<string>();

  source.split('\n').forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) return;
    const separator = line.indexOf(':');
    const tableName = separator < 0 ? '' : line.slice(0, separator).trim();
    const rawFields = separator < 0 ? '' : line.slice(separator + 1).trim();
    if (!identifier.test(tableName)) {
      errors.push(`Line ${index + 1}: use a valid table name before “:”.`);
      return;
    }
    if (tableNames.has(tableName.toLowerCase())) {
      errors.push(`Line ${index + 1}: table “${tableName}” is defined more than once.`);
      return;
    }
    tableNames.add(tableName.toLowerCase());
    const fields: ModelField[] = [];
    for (const rawField of rawFields.split(',')) {
      const field = rawField.trim();
      if (!field) continue;
      const match = /^([a-zA-Z_][a-zA-Z0-9_]*)\s+([a-zA-Z]+)(.*)$/.exec(field);
      if (!match) {
        errors.push(`Line ${index + 1}: “${field}” needs a name and a supported data type.`);
        continue;
      }
      const [, name, rawType, rawConstraints] = match;
      const type = rawType!.toUpperCase();
      if (!allowedTypes.has(type)) {
        errors.push(`Line ${index + 1}: “${rawType}” is not a supported SQLite field type.`);
        continue;
      }
      let constraints = rawConstraints!.trim();
      const primaryKey = /\bPRIMARY\s+KEY\b/i.test(constraints);
      const notNull = /\bNOT\s+NULL\b/i.test(constraints);
      const unique = /\bUNIQUE\b/i.test(constraints);
      const referencesMatch =
        /\bREFERENCES\s+([a-zA-Z_][a-zA-Z0-9_]*)\(([a-zA-Z_][a-zA-Z0-9_]*)\)/i.exec(constraints);
      constraints = constraints
        .replace(/\bPRIMARY\s+KEY\b/i, '')
        .replace(/\bNOT\s+NULL\b/i, '')
        .replace(/\bUNIQUE\b/i, '')
        .replace(/\bREFERENCES\s+[a-zA-Z_][a-zA-Z0-9_]*\([a-zA-Z_][a-zA-Z0-9_]*\)/i, '')
        .trim();
      if (constraints) {
        errors.push(`Line ${index + 1}: unsupported constraint “${constraints}”.`);
        continue;
      }
      fields.push({
        name: name!,
        type,
        primaryKey,
        notNull,
        unique,
        reference: referencesMatch
          ? { table: referencesMatch[1]!, field: referencesMatch[2]! }
          : null,
      });
    }
    if (!fields.length)
      errors.push(`Line ${index + 1}: add at least one valid field to “${tableName}”.`);
    if (fields.filter((field) => field.primaryKey).length !== 1) {
      errors.push(`Line ${index + 1}: “${tableName}” needs exactly one PRIMARY KEY.`);
    }
    const fieldNames = new Set<string>();
    for (const field of fields) {
      if (fieldNames.has(field.name.toLowerCase())) {
        errors.push(`Line ${index + 1}: duplicate field “${field.name}” in “${tableName}”.`);
      }
      fieldNames.add(field.name.toLowerCase());
    }
    entities.push({ name: tableName, fields });
  });

  const entityByName = new Map(entities.map((entity) => [entity.name.toLowerCase(), entity]));
  for (const entity of entities) {
    for (const field of entity.fields) {
      if (!field.reference) continue;
      const target = entityByName.get(field.reference.table.toLowerCase());
      const targetField = target?.fields.find(
        (candidate) => candidate.name.toLowerCase() === field.reference?.field.toLowerCase(),
      );
      if (!targetField || (!targetField.primaryKey && !targetField.unique)) {
        errors.push(
          `${entity.name}.${field.name}: reference ${field.reference.table}(${field.reference.field}) must point to a primary key or unique field.`,
        );
      }
    }
  }

  const schemaSql =
    entities.length && errors.length === 0
      ? [
          'PRAGMA foreign_keys = ON;',
          ...entities.map(
            (entity) =>
              `CREATE TABLE ${entity.name} (\n${entity.fields
                .map((field) => {
                  const constraints = [
                    field.primaryKey ? 'PRIMARY KEY' : '',
                    field.notNull ? 'NOT NULL' : '',
                    field.unique ? 'UNIQUE' : '',
                    field.reference
                      ? `REFERENCES ${field.reference.table}(${field.reference.field})`
                      : '',
                  ].filter(Boolean);
                  return `  ${field.name} ${field.type}${constraints.length ? ` ${constraints.join(' ')}` : ''}`;
                })
                .join(',\n')}\n);`,
          ),
        ].join('\n\n')
      : '';
  const result = errors.length
    ? errors.map((error) => `- ${error}`).join('\n')
    : schemaSql || 'Add at least one entity to generate SQL.';
  return { entities, result, errors, schemaSql, sql: schemaSql };
};
