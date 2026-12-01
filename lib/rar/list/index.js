import {join} from 'node:path';
import {
    open,
    stripSlashes,
    toForwardSlash,
} from '../archive.js';

const toName = (entry) => toForwardSlash(entry.name);
const isInside = (prefix) => (name) => !prefix || name === prefix || name.startsWith(`${prefix}/`);
const toPath = (outerPath) => (name) => join(outerPath, name);

export const list = async (outerPath, innerPath) => {
    const archive = await open(outerPath);
    const prefix = stripSlashes(innerPath);
    
    return archive.entries
        .map(toName)
        .filter(isInside(prefix))
        .map(toPath(outerPath));
};
