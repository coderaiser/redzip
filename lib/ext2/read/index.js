import {posix} from 'node:path';
import {tryToCatch} from 'try-to-catch';
import {withFs} from '../disk-io.js';
import {toFsError} from '../to-fs-error.js';

const compareBySortDirection = (sort, dir) => (a, b) => a[sort] > b[sort] ? dir : a[sort] < b[sort] ? -dir : 0;
const {join} = posix;
const {assign} = Object;

const isNoFile = (error) => error && error.code === 'ENOENT';
const toStatType = (stat) => stat.isDirectory() ? 'dir' : 'file';

const createEnoent = (innerPath, verb) => assign(Error(`ENOENT: no such file or directory, ${verb} '${innerPath}'`), {
    code: 'ENOENT',
    path: innerPath,
});

const sortNames = (names, {sort = 'name', order = 'asc'}) => {
    const dir = order === 'desc' ? -1 : 1;
    
    return names.toSorted(compareBySortDirection(sort, dir));
};

export default async (outerPath, innerPath, options = {}) => {
    const {sort, order} = options;
    const path = innerPath || '/';
    
    const [error, result] = await tryToCatch(withFs, outerPath, async (fs) => {
        const stat = await fs.promises.stat(path);
        
        if (!stat.isDirectory()) {
            const content = await fs.promises.readFile(path);
            
            return assign(content, {
                type: 'file',
                contentLength: content.length,
            });
        }
        
        const names = await fs.promises.readdir(path);
        const entries = [];
        
        for (const name of names) {
            const entryStat = await fs.promises.stat(join(path, name));
            
            entries.push({
                name,
                size: entryStat.size,
                date: entryStat.mtime,
                type: toStatType(entryStat),
                owner: entryStat.uid,
            });
        }
        
        return sortNames(entries, {
            sort,
            order,
        });
    });
    
    if (error) {
        if (isNoFile(error))
            throw createEnoent(path, 'open');
        
        throw toFsError(error, path);
    }
    
    return result;
};
