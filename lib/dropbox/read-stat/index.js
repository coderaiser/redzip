import {getToken} from '../get-token/index.js';
import {findEntry} from '../find-entry/index.js';

export default async (outerPath, innerPath, overrides = {}) => {
    const token = await getToken(outerPath, overrides);
    const entry = await findEntry(token, innerPath, 'stat', overrides);
    const isDirectory = entry.type === 'directory';
    
    return {
        type: isDirectory ? 'dir' : 'file',
        name: entry.name,
        size: entry.size,
        date: entry.date,
        owner: 0,
        mode: isDirectory ? 0o755 : 0o644,
    };
};
