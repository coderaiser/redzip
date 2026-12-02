import {RarArchive} from '@bitplane/rars';
import {tryToCatch} from 'try-to-catch';

const {assign} = Object;

export const toForwardSlash = (name) => name.replace(/\\/g, '/');
export const stripSlashes = (name) => name.replace(/^\/|\/$/g, '');

const matchesName = (name) => (entry) => toForwardSlash(entry.name) === name;

const hasChild = (name) => (entry) => toForwardSlash(entry.name).startsWith(`${name}/`);

const createEnoent = (innerPath, verb) => {
    const error = Error(`ENOENT: no such file or directory, ${verb} '${innerPath}'`);
    
    return assign(error, {
        code: 'ENOENT',
        path: innerPath,
    });
};

export const open = async (outerPath) => {
    const [error, archive] = await tryToCatch(RarArchive.open, outerPath);
    
    if (error)
        throw assign(Error(`'${outerPath}' does not hold a valid RAR archive`), {
            code: 'RAR_NOT_ARCHIVE',
            path: outerPath,
        });
    
    return archive;
};

export const findEntry = (archive, innerPath, verb) => {
    const name = stripSlashes(innerPath);
    const entry = archive.entries.find(matchesName(name));
    
    if (entry)
        return entry;
    
    if (archive.entries.some(hasChild(name)))
        return {
            name,
            size: 0,
            isDirectory: true,
        };
    
    throw createEnoent(innerPath, verb);
};
