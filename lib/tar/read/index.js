import {dirname} from 'node:path';
import {sortify} from '@cloudcmd/sortify';
import {formatify} from '@cloudcmd/formatify';
import {
    listEntries,
    readEntryContent,
} from '../entries.js';

const {assign} = Object;

const stripSlashes = (name) => name.replace(/^\/|\/$/g, '');
const ifRaw = (type, fn, a) => type === 'raw' ? a : fn(a);
const toParent = (name) => dirname(name) === '.' ? '' : dirname(name);

const toLastSegment = (name) => name
    .split('/')
    .pop();

const isChildOf = (dir) => (entry) => toParent(entry.name) === dir;

const toListItem = (entry) => ({
    name: toLastSegment(entry.name),
    size: entry.size,
    date: entry.date,
    mode: entry.mode,
    type: entry.type,
    owner: 'root',
});

const matchesFile = (name) => (entry) => entry.name === name && entry.type === 'file';
const matchesDir = (name) => (entry) => entry.name === name && entry.type === 'directory';

const createEnoent = (path) => {
    const error = Error(`ENOENT: no such file or directory, open '${path}'`);
    
    return assign(error, {
        code: 'ENOENT',
        path,
    });
};

export default async (outerPath, innerPath, options = {}, {gzip, bzip2} = {}) => {
    const {
        type,
        order,
        sort,
    } = options;
    
    const name = stripSlashes(innerPath);
    
    const entries = await listEntries(outerPath, {
        gzip,
        bzip2,
    });
    
    if (entries.find(matchesFile(name))) {
        const content = await readEntryContent(outerPath, name, {
            gzip,
            bzip2,
        });
        
        return assign(content, {
            type: 'file',
            contentLength: content.length,
        });
    }
    
    if (name && !entries.find(matchesDir(name)))
        throw createEnoent(innerPath);
    
    const names = entries
        .filter(isChildOf(name))
        .map(toListItem);
    
    const sorted = sortify({
        sort,
        order,
    }, names);
    
    return ifRaw(type, formatify, sorted);
};
