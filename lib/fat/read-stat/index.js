import {tryCatch} from 'try-catch';
import {FatFsResult} from 'fatfs-wasm';
import {load} from '../disk-io.js';
import {toFsError} from '../to-fs-error.js';

const {assign} = Object;

const isNoFile = (e) => e && (e.result === FatFsResult.NO_FILE || e.result === FatFsResult.NO_PATH);

const createEnoent = (innerPath, verb) => {
    const error = Error(`ENOENT: no such file or directory, ${verb} '${innerPath}'`);
    
    assign(error, {
        code: 'ENOENT',
        path: innerPath,
    });
    
    return error;
};

const ROOT = {
    name: '',
    size: 0,
    date: new Date(0),
    isDirectory: true,
    isReadOnly: false,
};

const statPath = (disk, path) => {
    if (path === '/')
        return ROOT;
    
    return disk.stat(path);
};

const toStatType = (info) => info.isDirectory ? 'dir' : 'file';
const toMode = (info) => info.isDirectory ? 0o755 : info.isReadOnly ? 0o444 : 0o644;

export default async (outerPath, innerPath) => {
    const {disk} = await load(outerPath);
    const [statError, info] = tryCatch(statPath, disk, innerPath);
    
    if (statError) {
        if (isNoFile(statError))
            throw createEnoent(innerPath, 'stat');
        
        throw toFsError(statError, innerPath);
    }
    
    return {
        type: toStatType(info),
        name: info.name,
        size: info.size,
        date: info.date,
        owner: 0,
        mode: toMode(info),
    };
};
