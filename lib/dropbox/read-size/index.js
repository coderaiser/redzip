import format from 'format-io';
import {getToken} from '../get-token/index.js';
import {findEntry} from '../find-entry/index.js';
import {walk} from '../walk/index.js';

const sumFiles = (files) => {
    let sum = 0;
    
    for (const file of files)
        if (file.type === 'file')
            sum += file.size;
    
    return sum;
};

export default async (outerPath, innerPath, options = {}, overrides = {}) => {
    const {type} = options;
    
    const token = await getToken(outerPath, overrides);
    const entry = await findEntry(token, innerPath, 'stat', overrides);
    const isFile = entry.type === 'file';
    const sum = isFile ? entry.size : sumFiles(await walk(token, innerPath, overrides));
    
    if (type === 'raw')
        return sum;
    
    return format.size(sum);
};
