import {readFile as _readFile} from 'node:fs/promises';
import {tryCatch} from 'try-catch';
import {tryToCatch} from 'try-to-catch';
import {resolveAccessToken as _resolveAccessToken} from '@cloudcmd/dropbox';

const {assign} = Object;
const isString = (a) => typeof a === 'string';
const isToken = (a) => isString(a) && a.length > 0;

const isCredentials = (a) => a && isToken(a.client_id) && isToken(a.refresh_token);

export const getToken = async (outerPath, overrides = {}) => {
    const {
        readFile = _readFile,
        resolveAccessToken = _resolveAccessToken,
    } = overrides;
    
    const data = await readFile(outerPath, 'utf8');
    const [error, json] = tryCatch(JSON.parse, data);
    
    if (!error && isCredentials(json))
        return await getAccessToken(json, {
            resolveAccessToken,
            overrides,
            outerPath,
        });
    
    const {token} = json || {};
    
    if (error || !isToken(token))
        throw createError(outerPath);
    
    return token;
};

async function getAccessToken(json, {resolveAccessToken, overrides, outerPath}) {
    const [error, accessToken] = await tryToCatch(resolveAccessToken, {
        clientId: json.client_id,
        refreshToken: json.refresh_token,
    }, overrides);
    
    if (error)
        throw createError(outerPath);
    
    return accessToken;
}

function createError(path) {
    const error = Error(`EINVAL: invalid dropbox token file, read '${path}'`);
    
    return assign(error, {
        code: 'EINVAL',
        path,
    });
}
