import {posix} from 'node:path';

export const toGDrivePath = (innerPath) => {
    return posix.normalize(innerPath);
};