import {basename} from 'node:path';
import {openEntry} from '../load-entry/open-entry.js';

export const readStat = async (outerPath, innerPath, overrides = {}) => {
    const {type, name, size} = await openEntry(outerPath, innerPath, 'stat', overrides);
    const isDirectory = type === 'directory';
    
    return {
        type: isDirectory ? 'dir' : 'file',
        name: name || basename(outerPath),
        size,
        date: 0,
        owner: 0,
        mode: isDirectory ? 0o755 : 0o644,
    };
};
