import {join} from 'node:path';
import {listEntries} from '../entries.js';

const stripSlashes = (name) => name.replace(/^\/|\/$/g, '');
const toName = (entry) => entry.name;
const isInside = (prefix) => (entry) => !prefix || entry.name.startsWith(`${prefix}/`);
const isSame = (prefix) => (entry) => entry.type === 'file' && entry.name === prefix;
const toPath = (outerPath) => (name) => join(outerPath, name);

export const list = async (outerPath, innerPath, {gzip, bzip2} = {}) => {
    const entries = await listEntries(outerPath, {
        gzip,
        bzip2,
    });
    
    const prefix = stripSlashes(innerPath);
    const file = entries.filter(isSame(prefix));
    
    return (file.length ? file : entries.filter(isInside(prefix)))
        .map(toName)
        .map(toPath(outerPath));
};
