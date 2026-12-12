import {toQuery} from '../to-query/index.js';
import {toSegments} from '../to-segments/index.js';
import {toEntry} from '../to-entry/index.js';
import {queryFiles} from '../query-files/index.js';
import {createEnoent, createFsError} from '../to-fs-error/index.js';

const isNameMatch = (name) => (file) => file.name === name;

const ROOT = {
    id: 'root',
    name: '',
    size: 0,
    date: 0,
    mode: 0o755,
    owner: 'root',
    type: 'directory',
    native: false,
};

export const findChild = async (drive, parentId, name, context) => {
    const files = await queryFiles(
        drive,
        toQuery({
            parentId,
            name,
        }),
        context,
    );
    
    const found = files.filter(isNameMatch(name));
    
    if (found.length > 1)
        throw createFsError('EEXIST', 'ambiguous name', context.syscall, context.path);
    
    return found.length ? toEntry(found[0]) : null;
};

export const findEntry = async (drive, innerPath, syscall = 'stat') => {
    const context = {
        syscall,
        path: innerPath,
    };
    
    let entry = ROOT;
    
    for (const name of toSegments(innerPath)) {
        if (entry.type !== 'directory')
            throw createFsError('ENOTDIR', 'not a directory', syscall, innerPath);
        
        entry = await findChild(drive, entry.id, name, context);
        
        if (!entry)
            throw createEnoent(syscall, innerPath);
    }
    
    return entry;
};
