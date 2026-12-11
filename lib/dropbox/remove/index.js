import {remove as _remove} from '@cloudcmd/dropbox';
import {getToken} from '../get-token/index.js';
import {toDropboxPath} from '../to-dropbox-path/index.js';

export default async (outerPath, innerPath, overrides = {}) => {
    const {remove = _remove} = overrides;
    const token = await getToken(outerPath, overrides);
    
    await remove(token, toDropboxPath(innerPath));
};
