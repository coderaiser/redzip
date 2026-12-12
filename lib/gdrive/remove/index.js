import {tryToCatch} from 'try-to-catch';
import {createDrive} from '../create-drive/index.js';
import {findEntry} from '../find-entry/index.js';
import {toSegments} from '../to-segments/index.js';
import {createFsError, toFsError} from '../to-fs-error/index.js';

export default async (outerPath, innerPath, overrides = {}) => {
    if (!toSegments(innerPath).length)
        throw createFsError('EPERM', 'operation not permitted', 'unlink', innerPath);
    
    const drive = await createDrive(outerPath, overrides);
    const entry = await findEntry(drive, innerPath, 'unlink');
    
    const trash = () => drive.files.update({
        fileId: entry.id,
        requestBody: {
            trashed: true,
        },
    });
    
    const [error] = await tryToCatch(trash);
    
    if (error)
        throw toFsError(error, {
            syscall: 'unlink',
            path: innerPath,
        });
};
