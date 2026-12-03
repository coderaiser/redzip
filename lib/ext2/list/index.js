import {posix} from 'node:path';
import {tryToCatch} from 'try-to-catch';
import {withFs} from '../disk-io.js';
import {toFsError} from '../to-fs-error.js';

const {join} = posix;
const {assign} = Object;

const isNoFile = (error) => error && error.code === 'ENOENT';

const createEnoent = (innerPath, verb) => assign(Error(`ENOENT: no such file or directory, ${verb} '${innerPath}'`), {
    code: 'ENOENT',
    path: innerPath,
});

async function walkList(fs, outerPath, path) {
    const names = await fs.promises.readdir(path);
    const paths = [];
    
    for (const name of names) {
        const entryPath = join(path, name);
        const stat = await fs.promises.stat(entryPath);
        
        paths.push(join(outerPath, entryPath));
        
        if (stat.isDirectory())
            paths.push(...await walkList(fs, outerPath, entryPath));
    }
    
    return paths;
}

export const list = async (outerPath, innerPath) => {
    const path = innerPath || '/';
    const [error, result] = await tryToCatch(withFs, outerPath, async (fs) => {
        const stat = await fs.promises.stat(path);
        
        if (!stat.isDirectory())
            return [
                join(outerPath, path),
            ];
        
        return await walkList(fs, outerPath, path);
    });
    
    if (error) {
        if (isNoFile(error))
            throw createEnoent(path, 'stat');
        
        throw toFsError(error, path);
    }
    
    return result;
};
