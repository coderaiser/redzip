import {readFile, writeFile} from 'node:fs/promises';
import {FatFsDisk} from 'fatfs-wasm';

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
