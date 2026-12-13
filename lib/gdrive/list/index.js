import {join} from 'node:path';
import {createDrive} from '../create-drive/index.js';
import {findEntry} from '../find-entry/index.js';
import {walk} from '../walk/index.js';

const extractPath = (outerPath) => ({path}) => join(outerPath, path);

export const list = async (outerPath, innerPath, overrides = {}) => {
    const drive = await createDrive(outerPath, overrides);
    const entry = await findEntry(drive, innerPath, 'scandir');
    
    if (entry.type === 'file')
        return [
            join(outerPath, innerPath),
        ];
    
    const entries = await walk(drive, entry.id, innerPath, {
        syscall: 'scandir',
        path: innerPath,
    });
    
    return entries.map(extractPath(outerPath));
};
