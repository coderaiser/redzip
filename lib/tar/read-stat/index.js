import {listEntries} from '../entries.js';

const {assign} = Object;

const stripSlashes = (name) => name.replace(/^\/|\/$/g, '');
const toRootEntry = () => ({
    name: '',
    type: 'directory',
    size: 0,
    mode: 0o755,
});

const matchesName = (name) => (entry) => entry.name === name;

const toLastSegment = (name) => name
    .split('/')
    .pop() || '/';

const toStatType = (entry) => entry.type === 'directory' ? 'dir' : 'file';

const createEnoent = (innerPath) => {
    const error = Error(`ENOENT: no such file or directory, stat '${innerPath}'`);
    
    return assign(error, {
        code: 'ENOENT',
        path: innerPath,
    });
};

export default async (outerPath, innerPath, options, {gzip, bzip2} = {}) => {
    const name = stripSlashes(innerPath);
    const entries = await listEntries(outerPath, {
        gzip,
        bzip2,
    });
    
    const entry = name === '' ? toRootEntry() : entries.find(matchesName(name));
    
    if (!entry)
        throw createEnoent(innerPath);
    
    return {
        type: toStatType(entry),
        name: toLastSegment(entry.name),
        size: entry.size,
        date: entry.date,
        owner: 0,
        mode: entry.mode,
    };
};
