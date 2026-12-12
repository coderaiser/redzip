import {createDrive} from '../create-drive/index.js';
import {findEntry} from '../find-entry/index.js';

export default async (outerPath, innerPath, overrides = {}) => {
    const drive = await createDrive(outerPath, overrides);
    const entry = await findEntry(drive, innerPath, 'stat');
    
    return {
        type: entry.type === 'directory' ? 'dir' : 'file',
        name: entry.name,
        size: entry.size,
        date: entry.date,
        owner: 0,
        mode: entry.mode,
    };
};
