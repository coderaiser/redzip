import {mount, umount} from 'ext2fs';
import {tryToCatch} from 'try-to-catch';
import {FileDisk, withOpenFile} from './disk.js';
import {wrapMountError} from './detect.js';

export const withFs = (outerPath, fn) => withOpenFile(outerPath, 'r+', async (handle) => {
    const disk = new FileDisk(handle);
    const [mountError, fs] = await tryToCatch(mount, disk, 0);
    
    if (mountError)
        throw wrapMountError(outerPath, mountError);
    
    const [error, result] = await tryToCatch(fn, fs);
    
    await umount(fs);
    
    if (error)
        throw error;
    
    return result;
});
