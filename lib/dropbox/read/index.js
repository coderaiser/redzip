import {createReadStream as _createReadStream} from '@cloudcmd/dropbox';
import {getToken} from '../get-token/index.js';
import {findEntry} from '../find-entry/index.js';
import {listFolder} from '../list-folder/index.js';
import {toDropboxPath} from '../to-dropbox-path/index.js';

const {assign} = Object;

export default async (outerPath, innerPath, options = {}, overrides = {}) => {
    const {
        createReadStream = _createReadStream,
    } = overrides;
    
    const {
        type,
        sort,
        order,
    } = options;
    
    const token = await getToken(outerPath, overrides);
    const entry = await findEntry(token, innerPath, 'open', overrides);
    
    if (entry.type === 'directory')
        return await listFolder(token, innerPath, {
            type,
            sort,
            order,
        }, overrides);
    
    const stream = createReadStream(token, toDropboxPath(innerPath));
    
    return assign(stream, {
        type: 'file',
        contentLength: entry.size,
    });
};
