import {quote} from '../quote/index.js';
import {encodeName} from '../file-name/index.js';
import {toFsError} from '../to-fs-error/index.js';
import {
    toJson,
    fromJson,
    toName,
} from '../values/index.js';

const extractId = (object) => (a) => toName(object[a]);
const formatColumnValue = (start) => (a, i) => `${quote(a)} = $${start + i}`;
const getToJsonRowData = (row) => ({name, dataTypeID}) => [name, toJson(row[name], dataTypeID)];
const getName = ({name}) => name;
const extractNotNullCondition = (a) => `${quote(a)} IS NOT NULL`;
const {fromEntries} = Object;
const {stringify} = JSON;

const invalid = (path, detail) => toFsError('EINVAL', {
    syscall: 'read',
    path,
    detail,
});

const notNull = (columns) => columns
    .map(extractNotNullCondition)
    .join(' AND ');

const checkFields = ({from}, fields) => {
    const names = new Set(fields.map(getName));
    
    if (names.size !== fields.length)
        throw invalid(from, 'duplicate column names');
};

export const toObject = (row, fields) => fromEntries(fields.map(getToJsonRowData(row)));

export const toContent = (object) => stringify(object, null, 4);

export const where = (columns, start = 1) => columns
    .map(formatColumnValue(start))
    .join(' AND ');

export const toKeyValues = ({keyTypes = []}, values) => values.map((value, i) => {
    // a name is already database text, only bytea has to be decoded
    if (keyTypes[i] === 17)
        return fromJson(value, 17);
    
    return value;
});

export const countRows = async (query, {from, columns}) => {
    if (!columns.length)
        return 0;
    
    const {rows} = await query(`SELECT count(*) AS count FROM ${from} WHERE ${notNull(columns)}`);
    
    return Number(rows[0].count);
};

export const listFiles = async (query, source, {offset, limit}) => {
    const {from, columns} = source;
    
    if (!columns.length)
        return [];
    
    const order = columns
        .map(quote)
        .join(', ');
    
    const text = `SELECT * FROM ${from} WHERE ${notNull(columns)} ORDER BY ${order} LIMIT $1 OFFSET $2`;
    const {rows, fields} = await query(text, [limit, offset]);
    
    checkFields(source, fields);
    
    const files = [];
    
    for (const row of rows) {
        const object = toObject(row, fields);
        const name = encodeName(columns.map(extractId(object)));
        
        files.push({
            name,
            content: toContent(object),
        });
    }
    
    const names = new Set(files.map(getName));
    
    if (names.size !== files.length)
        throw invalid(from, 'one name matches more than one row');
    
    return files;
};

export const findRow = async (query, source, values, {lock} = {}) => {
    const {from, columns} = source;
    const suffix = lock ? ' FOR UPDATE' : '';
    const text = `SELECT * FROM ${from} WHERE ${where(columns)} LIMIT 2${suffix}`;
    const {rows, fields} = await query(text, toKeyValues(source, values));
    
    checkFields(source, fields);
    
    if (rows.length > 1)
        throw invalid(from, 'one name matches more than one row');
    
    const [row] = rows;
    
    return {
        row: row && toObject(row, fields),
        fields,
    };
};
