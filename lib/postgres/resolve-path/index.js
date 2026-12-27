import {toFsError} from '../to-fs-error/index.js';

const OFFSET = 'offset';

const isFile = (a) => a.endsWith('.json');
const isPage = (a, limit) => /^[1-9]\d*$/.test(a) && !(Number(a) % limit);

export const resolvePath = (innerPath, limit, syscall) => {
    const parts = innerPath
        .split('/')
        .filter(Boolean);
    
    const [
        dir,
        second,
        page,
        file,
    ] = parts;
    
    const {length} = parts;
    
    if (!length)
        return {
            type: 'root',
        };
    
    if (length === 1)
        return {
            type: 'directory',
            dir,
        };
    
    if (length === 2 && second === OFFSET)
        return {
            type: 'offset',
            dir,
        };
    
    if (length === 2 && isFile(second))
        return {
            type: 'file',
            dir,
            file: second,
        };
    
    const inPage = second === OFFSET && isPage(page, limit);
    
    if (inPage && length === 3)
        return {
            type: 'page',
            dir,
            offset: Number(page),
        };
    
    if (inPage && length === 4 && isFile(file))
        return {
            type: 'file',
            dir,
            file,
        };
    
    throw toFsError('ENOENT', {
        syscall,
        path: innerPath,
    });
};
