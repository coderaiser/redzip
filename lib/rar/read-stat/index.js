import {
    open,
    findEntry,
    stripSlashes,
    toForwardSlash,
} from '../archive.js';

const toStatType = ({isDirectory}) => isDirectory ? 'dir' : 'file';
const toMode = ({isDirectory}) => isDirectory ? 0o755 : 0o644;

const toLastSegment = (name) => toForwardSlash(name)
    .split('/')
    .pop();

const ROOT = {
    name: '',
    size: 0,
    mtime: undefined,
    isDirectory: true,
};

export default async (outerPath, innerPath) => {
    const archive = await open(outerPath);
    const name = stripSlashes(innerPath);
    const entry = name ? findEntry(archive, name, 'stat') : ROOT;
    
    return {
        type: toStatType(entry),
        name: toLastSegment(entry.name) || '/',
        size: entry.size,
        date: entry.mtime,
        owner: 0,
        mode: toMode(entry),
    };
};
