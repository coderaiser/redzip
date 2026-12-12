import {tryToCatch} from 'try-to-catch';
import {toGDrivePath} from '../to-gdrive-path/index.js';
import {createEnoent} from '../to-fs-error/index.js';

export const listFolder = async (token, innerPath, options = {}, overrides = {}) => {
    const {readDir = null} = overrides;

    const path = toGDrivePath(innerPath);

    let result;
    if (readDir) {
        const [error, res] = await tryToCatch(readDir, token, path, {
            syscall: options.syscall || 'scandir',
        });

        if (error)
            throw createEnoent(options.syscall || 'scandir', innerPath);

        result = res;
    } else {
        throw new Error('EINVAL: readDir mock function required');
    }

    if (result && result.files) {
        return result.files;
    }

    return [];
};