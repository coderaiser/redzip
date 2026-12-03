import {posix} from 'node:path';
import {tryToCatch} from 'try-to-catch';
import {withFs} from '../disk-io.js';
import {toFsError} from '../to-fs-error.js';

const {join} = posix;
const {assign} = Object;

const isNoFile = (error) => error && error.code === 'ENOENT';
const isDirError = (error) => error && error.code === 'EISDIR';

const createEnoent = (innerPath, verb) => assign(Error(`ENOENT: no such file or directory, ${verb} '${innerPath}'`), {
    code: 'ENOENT',
    path: innerPath,
});

async function removeRecursive(fs, innerPath) {
    const [unlinkError] = await tryToCatch(fs.promises.unlink, innerPath);
    
    if (!unlinkError)
        return;
    
    if (isNoFile(unlinkError))
        throw createEnoent(innerPath, 'open');
    
    if (!isDirError(unlinkError))
        throw toFsError(unlinkError, innerPath);
    
    const names = await fs.promises.readdir(innerPath);
    
    for (const name of names)
        await removeRecursive(fs, join(innerPath, name));
    
    await fs.promises.rmdir(innerPath);
}

export default async (outerPath, innerPath) => {
    const [error] = await tryToCatch(withFs, outerPath, async (fs) => await removeRecursive(fs, innerPath));
    
    if (error)
        throw toFsError(error, innerPath);
};
