import {quote} from '../quote/index.js';
import {toFsError} from '../to-fs-error/index.js';

const isNameEqualToName = (name) => (a) => a.name === name;
const getAtttypid = (a) => a.atttypid;
const getAttname = (a) => a.attname;
const isIndisPrimary = (a) => a.indisprimary;
const isAttnameEqualToColumn = (column) => (a) => a.attname === column;
const isNameInDirs = (dirs) => ({name}) => Object.hasOwn(dirs, name);
const TABLES = ['r', 'p'];

const RELATIONS = `
SELECT c.relname AS name, c.relkind AS kind
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = $1 AND c.relkind IN ('r', 'p', 'v', 'm')
ORDER BY c.relname
`;

const INDEXES = `
SELECT i.indisprimary, i.indisunique,
       i.indpred IS NOT NULL AS partial,
       i.indexprs IS NOT NULL AS expression,
       i.indnkeyatts,
       a.attname, a.attnotnull, a.atttypid, i.indexrelid
FROM pg_index i
JOIN pg_attribute a ON a.attrelid = i.indrelid
    AND a.attnum = ANY(i.indkey)
    AND array_position(i.indkey, a.attnum) < i.indnkeyatts
WHERE i.indrelid = $1::regclass AND i.indisunique
ORDER BY i.indexrelid, array_position(i.indkey, a.attnum)
`;

const loadRelations = async (query, {schema, dirs}) => {
    const {rows} = await query(RELATIONS, [schema]);
    const collision = rows.find(isNameInDirs(dirs));
    
    if (collision)
        throw toFsError('EINVAL', {
            syscall: 'scandir',
            path: collision.name,
            detail: 'dirs item has the name of a relation',
        });
    
    return rows;
};

export const listRelations = async (query, config) => {
    const relations = await loadRelations(query, config);
    const names = [];
    
    for (const {name} of relations) {
        names.push(name);
    }
    
    return names.concat(Object.keys(config.dirs));
};

const isUniqueColumn = (indexes, column) => indexes.some((a) => {
    const single = a.attname === column && a.indnkeyatts === 1;
    
    return single
        && a.attnotnull
        && !a.partial
        && !a.expression;
});

const findKey = async (query, {schema, names}, {name, kind}) => {
    const isTable = TABLES.includes(kind);
    const column = Object.hasOwn(names, name) ? names[name] : '';
    
    if (column && !isTable)
        return {
            isTable,
            columns: [column],
            keyTypes: [],
        };
    
    const {rows} = await query(INDEXES, [`${quote(schema)}.${quote(name)}`]);
    
    if (column && !isUniqueColumn(rows, column))
        throw toFsError('EINVAL', {
            syscall: 'scandir',
            path: name,
            detail: `column must be NOT NULL and unique: ${name}.${column}`,
        });
    
    const key = column
        ? [
            rows.find(isAttnameEqualToColumn(column)),
        ]
        : rows.filter(isIndisPrimary);
    
    return {
        isTable,
        columns: key.map(getAttname),
        keyTypes: key.map(getAtttypid),
    };
};

export const findSource = async (query, config, name) => {
    const {schema, dirs} = config;
    const relations = await loadRelations(query, config);
    
    if (Object.hasOwn(dirs, name)) {
        const dir = dirs[name];
        const sql = dir.read
            .trim()
            .replace(/;\s*(--.*)?$/, '');
        
        return {
            dir,
            from: `(${sql}\n) AS q`,
            columns: [dir.name],
            keyTypes: [],
            isTable: false,
        };
    }
    
    const relation = relations.find(isNameEqualToName(name));
    
    if (!relation)
        throw toFsError('ENOENT', {
            syscall: 'stat',
            path: name,
        });
    
    return {
        from: `${quote(schema)}.${quote(name)}`,
        ...await findKey(query, config, relation),
    };
};
