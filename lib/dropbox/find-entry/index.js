import {posix} from 'node:path';
import {listFolder} from '../list-folder/index.js';
import {toDropboxPath} from '../to-dropbox-path/index.js';
import {createEnoent} from '../to-fs-error/index.js';

const {dirname, basename} = posix;

const ROOT = {
    name: '',
    size: 0,
    date: 0,
    mode: '',
    owner: '',
    type: 'directory',
};

export const findEntry = async (token, innerPath, syscall = 'stat', overrides = {}) => {
    if (innerPath === '/')
        return ROOT;
    
    const path = toDropboxPath(innerPath);
    
    const files = await listFolder(token, dirname(path), {
        type: 'raw',
        syscall,
    }, overrides);
    
    const name = basename(path);
    
    for (const file of files)
        if (file.name === name)
            return file;
    
    throw createEnoent(syscall, innerPath);
};
