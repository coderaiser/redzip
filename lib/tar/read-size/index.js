import format from 'format-io';
import {listEntries} from '../entries.js';

const stripSlashes = (name) => name.replace(/^\/|\/$/g, '');
const isFile = (entry) => entry.type === 'file';
const isUnder = (prefix) => (entry) => !prefix || entry.name === prefix || entry.name.startsWith(`${prefix}/`);
const toSize = (entry) => entry.size;
const sum = (a, b) => a + b;

export default async (outerPath, innerPath, options = {}, {gzip, bzip2} = {}) => {
    const {type} = options;
    const entries = await listEntries(outerPath, {
        gzip,
        bzip2,
    });
    
    const total = entries
        .filter(isFile)
        .filter(isUnder(stripSlashes(innerPath)))
        .map(toSize)
        .reduce(sum, 0);
    
    if (type === 'raw')
        return total;
    
    return format.size(total);
};
