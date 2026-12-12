import format from 'format-io';
import {createDrive} from '../create-drive/index.js';
import {findEntry} from '../find-entry/index.js';
import {walk} from '../walk/index.js';

const sumFiles = (files) => {
    let sum = 0;
    
    for (const file of files)
        if (file.type === 'file')
            sum += file.size;
    
    return sum;
};

export default async (outerPath, innerPath, options = {}, overrides = {}) => {
    const {type} = options;
    
    const drive = await createDrive(outerPath, overrides);
    const entry = await findEntry(drive, innerPath, 'stat');
    
    const sum = entry.type === 'file'
        ? entry.size
        : sumFiles(await walk(drive, entry.id, innerPath, {
            syscall: 'stat',
            path: innerPath,
        }));
    
    if (type === 'raw')
        return sum;
    
    return format.size(sum);
};
