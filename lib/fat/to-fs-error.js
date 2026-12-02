import {FatFsResult} from 'fatfs-wasm';

const {assign} = Object;

// fatfs-wasm throws plain FatFsError instances that carry only
// `.result` (a numeric FatFsResult code) and a generic `.message`.
// Every other redzip backend (zip, local, tar, rar) throws errors
// with `.code`/`.path`, and callers such as @cloudcmd/fileop's
// `operate.js` build their user-facing message from exactly those
// two fields (`${error.code}: ${error.path}`). Without this, any
// FatFsError that isn't already normalized to ENOENT shows up as
// "undefined: undefined" instead of a real message.
export const toFsError = (error, path) => {
    if (error.code)
        return error;
    
    const name = FatFsResult[error.result] || 'EIO';
    
    assign(error, {
        code: `FAT_${name}`,
        path,
    });
    
    return error;
};
