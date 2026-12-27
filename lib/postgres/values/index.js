import {Buffer} from 'node:buffer';
import pg from 'pg';
import {toFsError} from '../to-fs-error/index.js';

const BYTEA = 17;
const BYTEA_ARRAY = 1001;
const JSON_TYPES = [114, 3802];
const TEXT_ARRAY = 1009;

const TEXT = [
    1082,
    1083,
    1266,
    1114,
    1184,
    1186,
];

// 1231 is numeric[]: pg parses its items as floats
const ARRAY = [
    1182,
    1183,
    1270,
    1115,
    1185,
    1187,
    1231,
];

const {stringify} = JSON;
const {isArray} = Array;
const isString = (a) => typeof a === 'string';
const keep = (a) => a;

export const types = {
    getTypeParser: (id, format) => {
        if (TEXT.includes(id))
            return keep;
        
        if (ARRAY.includes(id))
            return pg.types.getTypeParser(TEXT_ARRAY, format);
        
        return pg.types.getTypeParser(id, format);
    },
};

const encodeBytea = (value) => {
    if (isArray(value))
        return value.map(encodeBytea);
    
    if (value === null)
        return null;
    
    return value.toString('base64');
};

const decodeBytea = (value) => {
    if (value === null)
        return null;
    
    if (isArray(value))
        return value.map(decodeBytea);
    
    if (!isString(value) || !/^[A-Za-z\d+/\s]*={0,2}$/.test(value))
        throw toFsError('EINVAL', {
            syscall: 'write',
            path: '',
            detail: 'base64 expected',
        });
    
    return Buffer.from(value, 'base64');
};

const isBytea = (id) => id === BYTEA || id === BYTEA_ARRAY;

export const toJson = (value, id) => {
    if (value === null)
        return null;
    
    if (isBytea(id))
        return encodeBytea(value);
    
    return value;
};

export const fromJson = (value, id) => {
    if (value === null)
        return null;
    
    if (isBytea(id))
        return decodeBytea(value);
    
    if (JSON_TYPES.includes(id))
        return stringify(value);
    
    return value;
};

export const toName = (value) => isString(value) ? value : stringify(value);
