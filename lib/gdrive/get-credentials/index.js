import {readFile as _readFile} from 'node:fs/promises';
import {tryCatch} from 'try-catch';

const isString = (a) => typeof a === 'string';
const isFilled = (a) => isString(a) && a.length > 0;
const {assign} = Object;

export const getCredentials = async (outerPath, overrides = {}) => {
    const {
        readFile = _readFile,
    } = overrides;
    
    const data = await readFile(outerPath, 'utf8');
    const [error, json] = tryCatch(JSON.parse, data);
    
    const {
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
    } = json || {};
    
    if (error || !isFilled(clientId) || !isFilled(clientSecret) || !isFilled(refreshToken))
        throw createError(outerPath);
    
    return {
        clientId,
        clientSecret,
        refreshToken,
    };
};

function createError(path) {
    const error = Error(`EINVAL: invalid gdrive credentials file, read '${path}'`);
    
    return assign(error, {
        code: 'EINVAL',
        path,
    });
}
