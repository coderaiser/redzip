import {posix} from 'node:path';
import {tryToCatch} from 'try-to-catch';
import {withFs} from '../disk-io.js';
import {toFsError} from '../to-fs-error.js';

const {basename} = posix;
const {assign} = Object;

const isNoFile = (error) => error && error.code === 'ENOENT';
const toStatType = (stat) => stat.isDirectory() ? 'dir' : 'file';

const createEnoent = (innerPath, verb) => assign(Error(`ENOENT: no such file or directory, ${verb} '${innerPath}'`), {
    code: 'ENOENT',
    path: innerPath,
});

export default async (outerPath, innerPath) => {
    const path = innerPath || '/';
    const [error, stat] = await tryToCatch(withFs, outerPath, (fs) => fs.promises.stat(path));
    
    if (error) {
        if (isNoFile(error))
            throw createEnoent(path, 'stat');
        
        throw toFsError(error, path);
    }
    
    return {
        type: toStatType(stat),
        name: basename(path) || '/',
        size: stat.size,
        date: stat.mtime,
        owner: stat.uid,
        mode: stat.mode,
    };
};
