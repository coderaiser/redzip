import {Buffer} from 'node:buffer';
import {posix} from 'node:path';
import {sortify} from '@cloudcmd/sortify';
import {formatify} from '@cloudcmd/formatify';
import {
    open,
    findEntry,
    stripSlashes,
    toForwardSlash,
} from '../archive.js';

const {assign} = Object;
const {dirname} = posix;

const ifRaw = (type, fn, a) => type === 'raw' ? a : fn(a);
const toParent = (name) => dirname(name) === '.' ? '' : dirname(name);

const toLastSegment = (name) => name
    .split('/')
    .pop();

const toListItem = (entry) => ({
    name: toLastSegment(toForwardSlash(entry.name)),
    size: entry.size,
    date: entry.mtime,
    mode: entry.isDirectory ? 0o755 : 0o644,
    type: entry.isDirectory ? 'directory' : 'file',
    owner: 'root',
});

const isChildOf = (dir) => (entry) => toParent(toForwardSlash(entry.name)) === dir;

export default async (outerPath, innerPath, options = {}) => {
    const {
        type,
        order,
        sort,
    } = options;
    
    const archive = await open(outerPath);
    const name = stripSlashes(innerPath);
    const entry = name ? findEntry(archive, name, 'open') : null;
    
    if (entry && !entry.isDirectory) {
        const content = Buffer.from(await entry.bytes());
        
        return assign(content, {
            type: 'file',
            contentLength: content.length,
        });
    }
    
    const names = archive.entries
        .filter(isChildOf(name))
        .map(toListItem);
    
    const sorted = sortify({
        sort,
        order,
    }, names);
    
    return ifRaw(type, formatify, sorted);
};
