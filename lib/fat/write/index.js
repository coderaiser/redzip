import {posix} from 'node:path';
import {Buffer} from 'node:buffer';
import {tryCatch} from 'try-catch';
import {FatFsResult} from 'fatfs-wasm';
import {load, saveDisk} from '../disk-io.js';

const {dirname} = posix;

const isNoPath = (e) => e && e.result === FatFsResult.NO_PATH;
const isExist = (e) => e && e.result === FatFsResult.EXIST;

function mkdirp(disk, path) {
    if (!path || path === '/')
        return;
    
    const mkdir = disk.mkdir.bind(disk);
    const [error] = tryCatch(mkdir, path);
    
    if (!error)
        return;
    
    if (isExist(error))
        return;
    
    if (isNoPath(error)) {
        mkdirp(disk, dirname(path));
        disk.mkdir(path);
        
        return;
    }
    
    throw error;
}

export default async (outerPath, innerPath, stream) => {
    const {disk, data} = await load(outerPath);
    
    if (!stream) {
        mkdirp(disk, innerPath);
        await saveDisk(outerPath, data);
        
        return;
    }
    
    const chunks = [];
    
    for await (const chunk of stream)
        chunks.push(Buffer.from(chunk));
    
    const content = Buffer.concat(chunks);
    const writeFile = disk.writeFile.bind(disk);
    const unlink = disk.unlink.bind(disk);
    
    tryCatch(unlink, innerPath);
    
    const [writeError] = tryCatch(writeFile, innerPath, content);
    
    if (writeError) {
        if (!isNoPath(writeError))
            throw writeError;
        
        mkdirp(disk, dirname(innerPath));
        disk.writeFile(innerPath, content);
    }
    
    await saveDisk(outerPath, data);
};
