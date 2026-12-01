import {posix} from 'node:path';
import format from 'format-io';
import {load} from '../disk-io.js';

const {join} = posix;

function sumSize(disk, path) {
    let sum = 0;
    const dir = disk.openDir(path);
    
    for (const info of dir) {
        if (info.isDirectory)
            sum += sumSize(disk, join(path, info.name));
        else
            sum += info.size;
    }
    
    dir.close();
    
    return sum;
}

export default async (outerPath, innerPath, options = {}) => {
    const {type} = options;
    const loaded = await load(outerPath);
    
    const sum = sumSize(loaded.disk, innerPath || '/');
    
    if (type === 'raw')
        return sum;
    
    return format.size(sum);
};
