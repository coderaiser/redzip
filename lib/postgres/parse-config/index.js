import {readFile as _readFile} from 'node:fs/promises';
import {tryCatch} from 'try-catch';
import {toFsError} from '../to-fs-error/index.js';

const isBool = (a) => typeof a === 'boolean';

const {parse} = JSON;
const {isArray} = Array;
const {isInteger} = Number;

const isString = (a) => typeof a === 'string';
const isFilledString = (a) => isString(a) && Boolean(a);
const isObject = (a) => Boolean(a) && typeof a === 'object' && !isArray(a);

const isDir = (dir) => {
    if (!isObject(dir))
        return false;
    
    const {
        name,
        read,
        create = '',
        write = '',
        remove = '',
    } = dir;
    
    return [name, read].every(isFilledString) && [create, write, remove].every(isString);
};

const findInvalidKey = ({url, schema, limit, readonly, names, dirs}) => {
    if (!isFilledString(url))
        return 'url';
    
    if (!isFilledString(schema))
        return 'schema';
    
    if (!isInteger(limit) || limit < 1)
        return 'limit';
    
    if (!isBool(readonly))
        return 'readonly';
    
    if (!isObject(names) || !Object.values(names).every(isFilledString))
        return 'names';
    
    if (!isObject(dirs) || !Object.values(dirs).every(isDir))
        return 'dirs';
    
    return '';
};

export const parseConfig = async (outerPath, overrides = {}) => {
    const {
        readFile = _readFile,
    } = overrides;
    
    const data = await readFile(outerPath, 'utf8');
    const [parseError, json] = tryCatch(parse, data);
    
    const fail = (detail) => toFsError('EINVAL', {
        syscall: 'open',
        path: outerPath,
        detail,
    });
    
    if (parseError || !isObject(json))
        throw fail('JSON object expected');
    
    const config = {
        schema: 'public',
        limit: 100,
        readonly: false,
        names: {},
        dirs: {},
        ...json,
    };
    
    const key = findInvalidKey(config);
    
    if (key)
        throw fail(`invalid key: ${key}`);
    
    return config;
};
