import {tryCatch} from 'try-catch';
import {FatFsDisk, FatFsResult} from 'fatfs-wasm';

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
    
    if (error.result === FatFsResult.NO_FILESYSTEM)
        throw Error(`'${outerPath}' does not hold a FAT filesystem`);
    
    throw error;
};
