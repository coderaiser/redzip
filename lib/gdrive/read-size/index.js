import {getToken} from '../get-token/index.js';
import {findEntry} from '../find-entry/index.js';
import {toFsError} from '../to-fs-error/index.js';

export const readSize = async (outerPath, innerPath, options, overrides = {}) => {
    const {type, ...optionsWithoutType} = options;

    const token = await getToken(outerPath, overrides);
    const entry = await findEntry(token, innerPath, 'stat', overrides);

    if (type === 'raw')
        return entry.size;

    return entry.size + ' B';
};