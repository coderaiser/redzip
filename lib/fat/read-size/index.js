import {posix} from 'node:path';
import {tryCatch} from 'try-catch';
import format from 'format-io';
import {load} from '../disk-io.js';
import {toFsError} from '../to-fs-error.js';

const {join} = posix;

const ROOT = {
    isDirectory: true,
    size: 0,
};

const statPath = (disk, path) => {
    if (path === '/')
        return ROOT;
    
    return disk.stat(path);
};

function sumDir(disk, path) {
    let sum = 0;
    const dir = disk.openDir(path);
    
    for (const info of dir) {
        if (info.isDirectory)
            sum += sumDir(disk, join(path, info.name));
        else
            sum += info.size;
    }
    
    dir.close();
    
    return sum;
}

// `innerPath` can point at a single file, not only a directory, when
// a caller (e.g. copymitter, before copying a file out of a `.img`)
// asks for its size: fall back to the file's own size instead of
// calling `disk.openDir()` on a non-directory, which fatfs-wasm
// rejects with a raw, unnormalized error.
function sumSize(disk, path) {
    const stat = statPath.bind(null, disk);
    const [statError, info] = tryCatch(stat, path);
    
    if (statError)
        throw toFsError(statError, path);
    
    if (!info.isDirectory)
        return info.size;
    
    return sumDir(disk, path);
}

export default async (outerPath, innerPath, options = {}) => {
    const {type} = options;
    const loaded = await load(outerPath);
    
    const sum = sumSize(loaded.disk, innerPath || '/');
    
    if (type === 'raw')
        return sum;
    
    return format.size(sum);
};
