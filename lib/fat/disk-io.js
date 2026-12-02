import {readFile, writeFile} from 'node:fs/promises';
import {FatFsDisk, FatFsResult} from 'fatfs-wasm';
import {tryToCatch} from 'try-to-catch';
import {assertFatImage} from './detect.js';
import {toFsError} from './to-fs-error.js';

export const loadDisk = async (outerPath) => {
    const buffer = await readFile(outerPath);
    const data = new Uint8Array(buffer);
    const disk = await FatFsDisk.create(data);
    
    disk.mount();
    disk
        .openDir('/')
        .close();
    
    return {
        disk,
        data,
    };
};

export const saveDisk = async (outerPath, data) => {
    await writeFile(outerPath, data);
};

export const load = async (outerPath) => {
    const [error, loaded] = await tryToCatch(loadDisk, outerPath);
    
    if (!error)
        return loaded;
    
    if (error.result === FatFsResult.NO_FILESYSTEM)
        await assertFatImage(outerPath, new Uint8Array(await readFile(outerPath)));
    
    throw toFsError(error, outerPath);
};
