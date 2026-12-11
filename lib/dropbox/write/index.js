import {createGunzip} from 'node:zlib';
import {pipe} from 'pipe-io';
import {
    createWriteStream as _createWriteStream,
    mkdir as _mkdir,
} from '@cloudcmd/dropbox';
import {getToken} from '../get-token/index.js';
import {toDropboxPath} from '../to-dropbox-path/index.js';

export default async (outerPath, innerPath, stream, options = {}, overrides = {}) => {
    const {unzip} = options;
    const {
        createWriteStream = _createWriteStream,
        mkdir = _mkdir,
    } = overrides;
    
    const token = await getToken(outerPath, overrides);
    const path = toDropboxPath(innerPath);
    
    if (!stream)
        return await mkdir(token, path);
    
    const writeStream = createWriteStream(token, path);
    
    if (unzip)
        return await pipe([stream, createGunzip(), writeStream]);
    
    await pipe([stream, writeStream]);
};
