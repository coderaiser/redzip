import {posix} from 'node:path';
import {tryCatch} from 'try-catch';
import {FatFsResult} from 'fatfs-wasm';
import {load, saveDisk} from '../disk-io.js';
import {toFsError} from '../to-fs-error.js';

const {join} = posix;
const {assign} = Object;

const isNoFile = (e) => e && (e.result === FatFsResult.NO_FILE || e.result === FatFsResult.NO_PATH);
const isNotEmpty = (e) => e && e.result === FatFsResult.DENIED;

const createEnoent = (innerPath, verb) => {
    const error = Error(`ENOENT: no such file or directory, ${verb} '${innerPath}'`);
    
    assign(error, {
        code: 'ENOENT',
        path: innerPath,
    });
    
    return error;
};

function removeRecursive(disk, innerPath) {
    const unlink = disk.unlink.bind(disk);
    const [unlinkError] = tryCatch(unlink, innerPath);
    
    if (!unlinkError)
        return;
    
    if (isNoFile(unlinkError))
        throw createEnoent(innerPath, 'open');
    
    if (!isNotEmpty(unlinkError))
        throw toFsError(unlinkError, innerPath);
    
    const dir = disk.openDir(innerPath);
    const names = [];
    
    for (const info of dir)
        names.push(info.name);
    
    dir.close();
    
    for (const name of names)
        removeRecursive(disk, join(innerPath, name));
    
    disk.unlink(innerPath);
}

export default async (outerPath, innerPath) => {
    const {disk, data} = await load(outerPath);
    
    removeRecursive(disk, innerPath);
    await saveDisk(outerPath, data);
};
