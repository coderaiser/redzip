import {posix} from 'node:path';
import {listFolder} from '../list-folder/index.js';

const {join} = posix;

export const walk = async (token, innerPath, overrides = {}) => {
    const files = await listFolder(token, innerPath, {
        type: 'raw',
    }, overrides);
    
    const result = [];
    
    for (const file of files) {
        const path = join(innerPath, file.name);
        
        result.push({
            ...file,
            path,
        });
        
        if (file.type === 'directory')
            result.push(...await walk(token, path, overrides));
    }
    
    return result;
};
