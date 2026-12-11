import {tryToCatch} from 'try-to-catch';
import {readDir as _readDir} from '@cloudcmd/dropbox';
import {toDropboxPath} from '../to-dropbox-path/index.js';
import {toFsError} from '../to-fs-error/index.js';

export const listFolder = async (token, innerPath, options = {}, overrides = {}) => {
    const {
        readDir = _readDir,
    } = overrides;
    
    const {syscall = 'scandir', ...readDirOptions} = options;
    const [error, result] = await tryToCatch(readDir, token, toDropboxPath(innerPath), readDirOptions);
    
    if (error)
        throw toFsError(error, {
            syscall,
            path: innerPath,
        });
    
    return result.files;
};
