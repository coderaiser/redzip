import {getToken} from '../get-token/index.js';
import {findEntry} from '../find-entry/index.js';
import {toFsError} from '../to-fs-error/index.js';

export const readStat = async (outerPath, innerPath, overrides = {}) => {
    const token = await getToken(outerPath, overrides);
    const entry = await findEntry(token, innerPath, 'stat', overrides);

    return {
        type: entry.type,
        name: entry.name,
        size: entry.size,
        date: entry.date,
        owner: entry.owner,
        mode: entry.mode,
    };
};