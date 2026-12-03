import {open} from 'node:fs/promises';
import {tryToCatch} from 'try-to-catch';

export class FileDisk {
    constructor(handle) {
        this.handle = handle;
    }
    
    read(buffer, bufferOffset, length, fileOffset) {
        return this.handle.read(buffer, bufferOffset, length, fileOffset);
    }
    
    write(buffer, bufferOffset, length, fileOffset) {
        return this.handle.write(buffer, bufferOffset, length, fileOffset);
    }
    
    discard() {
        return Promise.resolve();
    }
    
    flush() {
        return this.handle.datasync();
    }
} export const withOpenFile = async (path, flags, fn) => {
    const handle = await open(path, flags);
    const [error, result] = await tryToCatch(fn, handle);
    
    await handle.close();
    
    if (error)
        throw error;
    
    return result;
};
