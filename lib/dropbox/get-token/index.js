import {readFile as _readFile} from 'node:fs/promises';
import {tryCatch} from 'try-catch';

const isString = (a) => typeof a === 'string';
const {assign} = Object;
const isToken = (a) => isString(a) && a.length > 0;

export const getToken = async (outerPath, overrides = {}) => {
    const {
        readFile = _readFile,
    } = overrides;
    
    const data = await readFile(outerPath, 'utf8');
    const [error, json] = tryCatch(JSON.parse, data);
    
    const {token} = json || {};
    
    if (error || !isToken(token))
        throw createError(outerPath);
    
    return token;
};

function createError(path) {
    const error = Error(`EINVAL: invalid dropbox token file, read '${path}'`);
    
    return assign(error, {
        code: 'EINVAL',
        path,
    });
}
