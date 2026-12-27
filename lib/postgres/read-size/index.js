import format from 'format-io';
import {openEntry} from '../load-entry/open-entry.js';

export const readSize = async (outerPath, innerPath, options = {}, overrides = {}) => {
    const {size} = await openEntry(outerPath, innerPath, 'stat', overrides);
    
    if (options.type === 'raw')
        return size;
    
    return format.size(size);
};
