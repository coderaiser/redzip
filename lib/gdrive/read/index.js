import {assign} from 'node:util';
import {getToken} from '../get-token/index.js';
import {findEntry} from '../find-entry/index.js';
import {listFolder} from '../list-folder/index.js';
import {toGDrivePath} from '../to-gdrive-path/index.js';

export default async (outerPath, innerPath, options = {}, overrides = {}) => {
    const {type, sort, order} = options;

    const token = await getToken(outerPath, overrides);
    const entry = await findEntry(token, innerPath, 'open', overrides);

    if (entry.type === 'directory')
        return await listFolder(token, innerPath, {
            type,
            sort,
            order,
        }, overrides);

    const stream = null; // Will be provided via overrides in real implementation

    return assign(stream, {
        type: 'file',
        contentLength: entry.size,
    });
};