import {tryCatch} from 'try-catch';
import {FatFsDisk, FatFsResult} from 'fatfs-wasm';
import {toFsError} from './to-fs-error.js';

const {assign} = Object;

export const assertFatImage = async (outerPath, data, overrides = {}) => {
    const {create = FatFsDisk.create} = overrides;
    const disk = await create(data);
    
    const probe = () => {
        disk.mount();
        disk
            .openDir('/')
            .close();
    };
    
    const [error] = tryCatch(probe);
    
    if (!error)
        return;
    
    if (error.result === FatFsResult.NO_FILESYSTEM) {
        const notFat = Error(`'${outerPath}' does not hold a FAT filesystem`);
        
        throw assign(notFat, {
            code: 'FAT_NO_FILESYSTEM',
            path: outerPath,
        });
    }
    
    throw toFsError(error, outerPath);
};
