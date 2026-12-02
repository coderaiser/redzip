import {posix} from 'node:path';
import {tryCatch} from 'try-catch';
import {FatFsResult} from 'fatfs-wasm';
import {load, saveDisk} from '../disk-io.js';
import {pulloutWithLimit} from '../../pullout-limit.js';
import {toFsError} from '../to-fs-error.js';

const {dirname} = posix;

const isNoPath = (e) => e && e.result === FatFsResult.NO_PATH;
const isExist = (e) => e && e.result === FatFsResult.EXIST;

function mkdirp(disk, path) {
    if (!path || path === '/')
        return;
    
    const mkdir = disk.mkdir.bind(disk);
    const [error] = tryCatch(mkdir, path);
    
    if (!error)
        return;
    
    if (isExist(error))
        return;
    
    if (isNoPath(error)) {
        mkdirp(disk, dirname(path));
        disk.mkdir(path);
        
        return;
    }
    
    throw toFsError(error, path);
}

export default async (outerPath, innerPath, stream, options = {}) => {
    const {disk, data} = await load(outerPath);
    
    if (!stream) {
        mkdirp(disk, innerPath);
        await saveDisk(outerPath, data);
        
        return;
    }
    
    const content = await pulloutWithLimit(outerPath, stream, options);
    const writeFile = disk.writeFile.bind(disk);
    const unlink = disk.unlink.bind(disk);
    
    tryCatch(unlink, innerPath);
    
    const [writeError] = tryCatch(writeFile, innerPath, content);
    
    if (writeError) {
        if (!isNoPath(writeError))
            throw toFsError(writeError, innerPath);
        
        mkdirp(disk, dirname(innerPath));
        disk.writeFile(innerPath, content);
    }
    
    await saveDisk(outerPath, data);
};
