import {join} from 'node:path';
import {openEntry} from '../load-entry/open-entry.js';

const getJoinName = (outerPath, innerPath) => ({name}) => join(outerPath, innerPath, name);

export const list = async (outerPath, innerPath, overrides = {}) => {
    const {type, children} = await openEntry(outerPath, innerPath, 'scandir', overrides);
    
    if (type === 'file')
        return [
            join(outerPath, innerPath),
        ];
    
    return children.map(getJoinName(outerPath, innerPath));
};
