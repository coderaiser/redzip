import {posix} from 'node:path';
import {tryToCatch} from 'try-to-catch';
import {withFs} from '../disk-io.js';
import {toFsError} from '../to-fs-error.js';
import {pulloutWithLimit} from '../../pullout-limit.js';

const {dirname} = posix;
const {assign} = Object;

const isNoFile = (error) => error && error.code === 'ENOENT';

async function mkdirp(fs, path) {
    if (!path || path === '/')
        return;
    
    const [statError, stat] = await tryToCatch(fs.promises.stat, path);
    
    if (!statError) {
        if (stat.isDirectory())
            return;
        
        throw assign(Error(`ENOTDIR: not a directory, mkdir '${path}'`), {
            code: 'ENOTDIR',
            path,
        });
    }
    
    await mkdirp(fs, dirname(path));
    
    const [mkdirError] = await tryToCatch(fs.promises.mkdir, path);
    
    if (mkdirError)
        throw toFsError(mkdirError, path);
}

export default async (outerPath, innerPath, stream) => {
    const [error] = await tryToCatch(withFs, outerPath, async (fs) => {
        if (!stream)
            return await mkdirp(fs, innerPath);
        
        const parent = dirname(innerPath);
        const [statError, stat] = await tryToCatch(fs.promises.stat, parent);
        
        if (!statError && !stat.isDirectory())
            throw assign(Error(`ENOTDIR: not a directory, open '${innerPath}'`), {
                code: 'ENOTDIR',
                path: innerPath,
            });
        
        if (statError && isNoFile(statError))
            await mkdirp(fs, parent);
        
        const content = await pulloutWithLimit(outerPath, stream);
        
        await fs.promises.writeFile(innerPath, content);
    });
    
    if (error)
        throw toFsError(error, innerPath);
};
