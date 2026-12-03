import {createReadStream as _createReadStream} from 'node:fs';
import {
    realpath as _realpath,
    lstat,
} from 'node:fs/promises';
import {readify} from 'readify';
import {tryToCatch} from 'try-to-catch';

const notDir = (error) => error && error.code === 'ENOTDIR';

const {assign} = Object;

export default async (path, innerPath, overrides = {}) => {
    const {
        type,
        sort,
        order,
        createReadStream = _createReadStream,
        realpath = _realpath,
    } = overrides;
    
    const [error, result] = await tryToCatch(readify, path, {
        type,
        sort,
        order,
    });
    
    if (notDir(error)) {
        const [realPathError, pathReal] = await tryToCatch(realpath, path);
        const newPath = realPathError ? path : pathReal;
        const stream = createReadStream(newPath);
        
        const {size} = await lstat(newPath);
        
        assign(stream, {
            type: 'file',
            contentLength: size,
        });
        
        return stream;
    }
    
    if (error)
        throw error;
    
    return result.files;
};
