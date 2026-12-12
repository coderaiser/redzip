import {tryToCatch} from 'try-to-catch';
import {createDrive} from '../create-drive/index.js';
import {findEntry} from '../find-entry/index.js';
import {listFolder} from '../list-folder/index.js';
import {createFsError, toFsError} from '../to-fs-error/index.js';

const {assign} = Object;

export default async (outerPath, innerPath, options = {}, overrides = {}) => {
    const {
        type,
        sort,
        order,
    } = options;
    
    const drive = await createDrive(outerPath, overrides);
    const entry = await findEntry(drive, innerPath, 'open');
    
    if (entry.type === 'directory')
        return await listFolder(drive, entry.id, {
            type,
            sort,
            order,
        }, {
            syscall: 'scandir',
            path: innerPath,
        });
    
    if (entry.native)
        throw createFsError('ENOTSUP', 'native Google file has no content', 'open', innerPath);
    
    const get = () => drive.files.get({
        fileId: entry.id,
        alt: 'media',
    }, {
        responseType: 'stream',
    });
    
    const [error, response] = await tryToCatch(get);
    
    if (error)
        throw toFsError(error, {
            syscall: 'open',
            path: innerPath,
        });
    
    return assign(response.data, {
        type: 'file',
        contentLength: entry.size,
    });
};
