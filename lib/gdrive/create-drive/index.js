import {
    auth,
    drive as _drive,
} from '@googleapis/drive';
import {getCredentials} from '../get-credentials/index.js';

const defaultCache = new Map();
const DEFAULT_LIMIT = 100;

export const createDrive = async (outerPath, overrides = {}) => {
    const {
        OAuth2 = auth.OAuth2,
        drive = _drive,
        cache = defaultCache,
        limit = DEFAULT_LIMIT,
    } = overrides;
    
    const {
        clientId,
        clientSecret,
        refreshToken,
    } = await getCredentials(outerPath, overrides);
    
    const key = JSON.stringify([clientId, clientSecret, refreshToken]);
    
    if (cache.has(key))
        return cache.get(key);
    
    const client = new OAuth2(clientId, clientSecret);
    
    client.setCredentials({
        refresh_token: refreshToken,
    });
    
    const result = drive({
        version: 'v3',
        auth: client,
    });
    
    if (cache.size >= limit)
        cache.delete(cache
            .keys()
            .next().value);
    
    cache.set(key, result);
    
    return result;
};
