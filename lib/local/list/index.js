import {join} from 'node:path';
import {opendir} from 'node:fs/promises';
import {tryToCatch} from 'try-to-catch';

const notDir = (error) => error && error.code === 'ENOTDIR';

async function* walk(dir) {
    for await (const dirent of await opendir(dir)) {
        const {name} = dirent;
        const path = join(dir, name);
        
        if (dirent.isDirectory()) {
            yield path;
            yield* await walk(path);
        } else {
            yield path;
        }
    }
}

async function listAll(outerPath) {
    const names = [];
    
    for await (const name of await walk(outerPath)) {
        names.push(name);
    }
    
    return names;
}

export const list = async (outerPath) => {
    const [error, names] = await tryToCatch(listAll, outerPath);
    
    if (notDir(error))
        return [outerPath];
    
    if (error)
        throw error;
    
    return names;
};
