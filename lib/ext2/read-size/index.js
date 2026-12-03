import {posix} from 'node:path';
import {tryToCatch} from 'try-to-catch';
import format from 'format-io';
import {withFs} from '../disk-io.js';
import {toFsError} from '../to-fs-error.js';

const {join} = posix;

async function sumSize(fs, path) {
    const stat = await fs.promises.stat(path);
    
    if (!stat.isDirectory())
        return stat.size;
    
    return await sumDir(fs, path);
}

async function sumDir(fs, path) {
    const names = await fs.promises.readdir(path);
    let sum = 0;
    
    for (const name of names) {
        const entryPath = join(path, name);
        const stat = await fs.promises.stat(entryPath);
        
        sum += stat.isDirectory() ? await sumDir(fs, entryPath) : stat.size;
    }
    
    return sum;
}

export default async (outerPath, innerPath, options = {}) => {
    const {type} = options;
    const path = innerPath || '/';
    const [error, sum] = await tryToCatch(withFs, outerPath, async (fs) => await sumSize(fs, path));
    
    if (error)
        throw toFsError(error, path);
    
    if (type === 'raw')
        return sum;
    
    return format.size(sum);
};
