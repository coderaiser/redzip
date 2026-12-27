import {buffer} from 'node:stream/consumers';
import {gunzipSync} from 'node:zlib';
import {isDeepStrictEqual} from 'node:util';
import {tryCatch} from 'try-catch';
import {parseConfig} from '../parse-config/index.js';
import {resolvePath} from '../resolve-path/index.js';
import {withClient} from '../with-client/index.js';
import {findSource} from '../catalog/index.js';
import {decodeName} from '../file-name/index.js';
import {namedParams} from '../named-params/index.js';
import {quote} from '../quote/index.js';
import {toFsError} from '../to-fs-error/index.js';
import {fromJson, toName} from '../values/index.js';
import {
    findRow,
    where,
    toKeyValues,
} from '../rows/index.js';

const getParam = (params) => (a) => params[a];
const buildIndexingString = (a, i) => `$${i + 1}`;
const transformToKeyValues = (keyValues) => (a, i) => [a, keyValues[i]];

const transformIndexing = (a, i) => `${quote(a)} = $${i + 1}`;
const isExcludedFromNames = (names) => (a) => !names.includes(a);
const transformToJson = (types) => ([name, value]) => [name, fromJson(value, types.get(name))];
const extractId = (a) => [a.name, a.dataTypeID];
const isKeyEqual = (json, row) => (key) => !isDeepStrictEqual(json[key], row[key]);
const {parse} = JSON;
const {isArray} = Array;

const {
    keys,
    entries,
    fromEntries,
    hasOwn,
} = Object;

const createFail = (path) => (code, detail) => toFsError(code, {
    syscall: 'write',
    path,
    detail,
});

const readObject = async (stream, {unzip}, fail) => {
    const data = await buffer(stream);
    const content = unzip ? gunzipSync(data) : data;
    const [error, object] = tryCatch(parse, String(content));
    
    if (error || !object || typeof object !== 'object' || isArray(object))
        throw fail('EINVAL', 'JSON object expected');
    
    return object;
};

const getChanged = (json, row) => keys(json).filter(isKeyEqual(json, row));

const checkName = (json, columns, values, fail) => {
    for (const [i, column] of columns.entries())
        if (hasOwn(json, column) && toName(json[column]) !== values[i])
            throw fail('EINVAL', `${column} does not agree with the file name`);
};

const toParams = (object, fields) => {
    const types = new Map(fields.map(extractId));
    
    return fromEntries(
        entries(object).map(transformToJson(types)),
    );
};

const writeDir = async (query, {source, values, json, row, fields, fail}) => {
    const {dir, columns} = source;
    const changed = row ? getChanged(json, row) : [];
    
    checkName(json, columns, values, fail);
    
    if (row && !changed.length)
        return null;
    
    const sql = row ? dir.write : dir.create;
    
    if (!sql)
        throw fail('EROFS');
    
    const params = {
        ...toParams({
            ...row,
            ...json,
        }, fields),
        [dir.name]: values[0],
    };
    
    const {
        text,
        names,
        values: args,
    } = namedParams(sql, params);
    
    const lost = changed.find(isExcludedFromNames(names));
    
    if (lost)
        throw fail('EINVAL', `column cannot be changed: ${lost}`);
    
    return await query(text, args);
};

const update = async (query, {source, values, json, row, fields, fail}) => {
    const changed = getChanged(json, row);
    
    if (!changed.length)
        return null;
    
    const params = toParams(json, fields);
    const set = changed
        .map(transformIndexing)
        .join(', ');
    
    const text = `UPDATE ${source.from} SET ${set} WHERE ${where(source.columns, changed.length + 1)}`;
    
    const result = await query(text, [
        ...changed.map(getParam(params)),
        ...toKeyValues(source, values),
    ]);
    
    if (!result.rowCount)
        throw fail('ENOENT');
    
    return result;
};

const insert = async (query, {source, values, json, fields, fail}) => {
    const {columns, from} = source;
    
    checkName(json, columns, values, fail);
    
    const keyValues = toKeyValues(source, values);
    const params = {
        ...toParams(json, fields),
        ...fromEntries(columns.map(transformToKeyValues(keyValues))),
    };
    
    const names = keys(params);
    const list = names
        .map(quote)
        .join(', ');
    
    const places = names
        .map(buildIndexingString)
        .join(', ');
    
    return await query(`INSERT INTO ${from} (${list}) VALUES (${places})`, names.map(getParam(params)));
};

const chooseChange = ({source, row}) => {
    if (source.dir)
        return writeDir;
    
    if (row)
        return update;
    
    return insert;
};

export const write = async (outerPath, innerPath, stream, options = {}, overrides = {}) => {
    const config = await parseConfig(outerPath, overrides);
    const fail = createFail(innerPath);
    
    if (config.readonly)
        throw fail('EROFS');
    
    if (!stream)
        throw fail('EPERM');
    
    const path = resolvePath(innerPath, config.limit, 'write');
    
    if (path.type !== 'file')
        throw fail('EPERM');
    
    const json = await readObject(stream, options, fail);
    
    const save = async (query) => {
        const source = await findSource(query, config, path.dir);
        const {length} = source.columns;
        const values = length && decodeName(path.file, length);
        
        if (!values)
            throw fail('EINVAL', 'file name does not match the name columns');
        
        const {row, fields} = await findRow(query, source, values, {
            lock: source.isTable,
        });
        
        const context = {
            source,
            values,
            json,
            row,
            fields,
            fail,
        };
        
        const change = chooseChange(context);
        const result = await change(query, context);
        
        if (result?.rowCount > 1)
            throw fail('EINVAL', 'more than one row is affected');
    };
    
    await withClient(config, {
        readOnly: false,
    }, save, overrides);
};
