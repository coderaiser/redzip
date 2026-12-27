import {join} from 'node:path';
import {openEntry} from '../load-entry/open-entry.js';

export const list = async (outerPath, innerPath, overrides = {}) => {
    const {type, children} = await openEntry(outerPath, innerPath, 'scandir', overrides);
    
    if (type === 'file')
        return [
            join(outerPath, innerPath),
        ];
    
    return children.map(({name}) => join(outerPath, innerPath, name));
};
