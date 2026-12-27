import {tryCatch} from 'try-catch';
import {FatFsResult} from 'fatfs-wasm';
import {load} from '../disk-io.js';
import {toFsError} from '../to-fs-error.js';

const compareBySortDirection = (sort, dir) => (a, b) => a[sort] > b[sort] ? dir : a[sort] < b[sort] ? -dir : 0;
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

const sortNames = (names, {sort = 'name', order = 'asc'}) => {
    const dir = order === 'desc' ? -1 : 1;
    
    return names.toSorted(compareBySortDirection(sort, dir));
};

export default async (outerPath, innerPath, options = {}) => {
    const {sort, order} = options;
    
    const {disk} = await load(outerPath);
    const [statError, info] = tryCatch(statPath, disk, innerPath);
    
    if (statError) {
        if (isNoFile(statError))
            throw createEnoent(innerPath, 'open');
        
        throw toFsError(statError, innerPath);
    }
    
    if (!info.isDirectory) {
        const content = disk.readFile(innerPath);
        
        assign(content, {
            type: 'file',
            contentLength: content.length,
        });
        
        return content;
    }
    
    const dir = disk.openDir(innerPath);
    const names = [];
    
    for (const entry of dir) {
        names.push({
            name: entry.name,
            size: entry.size,
            date: entry.date,
            type: toStatType(entry),
            owner: 0,
        });
    }
    
    dir.close();
    
    return sortNames(names, {
        sort,
        order,
    });
};
