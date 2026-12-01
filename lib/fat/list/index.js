import {posix} from 'node:path';
import {load} from '../disk-io.js';

const {join} = posix;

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
    const loaded = await load(outerPath);
    
    return walkList(loaded.disk, outerPath, innerPath || '/');
};
