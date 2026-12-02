import {posix} from 'node:path';
import {tryCatch} from 'try-catch';
import {load} from '../disk-io.js';
import {toFsError} from '../to-fs-error.js';

const {join} = posix;

const ROOT = {
    isDirectory: true,
};

const statPath = (disk, path) => {
    if (path === '/')
        return ROOT;
    
    return disk.stat(path);
};

function walkList(disk, outerPath, path) {
    const paths = [];
    const dir = disk.openDir(path);
    
    for (const info of dir) {
        const entryPath = join(path, info.name);
        
        paths.push(join(outerPath, entryPath));
        
        if (info.isDirectory)
            paths.push(...walkList(disk, outerPath, entryPath));
    }
    
    dir.close();
    
    return paths;
}

export const list = async (outerPath, innerPath) => {
    const {disk} = await load(outerPath);
    const path = innerPath || '/';
    
    const stat = statPath.bind(null, disk);
    const [statError, info] = tryCatch(stat, path);
    
    if (statError)
        throw toFsError(statError, path);
    
    // same single-file shortcut the zip and local backends already
    // take: copying a lone file out of the image calls `list()` on
    // it before checking `isDirectory`, and fatfs-wasm's `openDir`
    // rejects a non-directory path with a raw, unnormalized error.
    if (!info.isDirectory)
        return [
            join(outerPath, path),
        ];
    
    return walkList(disk, outerPath, path);
};
