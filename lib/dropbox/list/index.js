import {join} from 'node:path';
import {getToken} from '../get-token/index.js';
import {findEntry} from '../find-entry/index.js';
import {walk} from '../walk/index.js';

export const list = async (outerPath, innerPath, overrides = {}) => {
    const token = await getToken(outerPath, overrides);
    const entry = await findEntry(token, innerPath, 'scandir', overrides);
    
    if (entry.type === 'file')
        return [
            join(outerPath, innerPath),
        ];
    
    const entries = await walk(token, innerPath, overrides);
    const paths = [];
    
    for (const {path} of entries)
        paths.push(join(outerPath, path));
    
    return paths;
};
