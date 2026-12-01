import format from 'format-io';
import {
    open,
    stripSlashes,
    toForwardSlash,
} from '../archive.js';

const isFile = (entry) => !entry.isDirectory;
const toSize = (entry) => entry.size;
const sum = (a, b) => a + b;

const isUnder = (prefix) => (entry) => {
    const name = toForwardSlash(entry.name);
    
    return !prefix || name === prefix || name.startsWith(`${prefix}/`);
};

export default async (outerPath, innerPath, options = {}) => {
    const {type} = options;
    const archive = await open(outerPath);
    
    const total = archive.entries
        .filter(isFile)
        .filter(isUnder(stripSlashes(innerPath)))
        .map(toSize)
        .reduce(sum, 0);
    
    if (type === 'raw')
        return total;
    
    return format.size(total);
};
