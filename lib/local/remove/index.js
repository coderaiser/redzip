import {
    rmdir as _rmdir,
    unlink as _unlink,
} from 'node:fs/promises';
import {tryToCatch} from 'try-to-catch';

const notDir = (error) => error && error.code === 'ENOTDIR';
const winNotDir = (error) => error && error.code === 'ENOENT';

export default async (outerPath, overrides = {}) => {
    const {
        rmdir = _rmdir,
        unlink = _unlink,
    } = overrides;
    
    const [error] = await tryToCatch(rmdir, outerPath);
    
    if (!error)
        return;
    
    if (notDir(error) || winNotDir(error))
        return await unlink(outerPath);
    
    throw error;
};
