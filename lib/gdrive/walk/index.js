import {posix} from 'node:path';
import {toQuery} from '../to-query/index.js';
import {toEntry} from '../to-entry/index.js';
import {queryFiles} from '../query-files/index.js';

const {join} = posix;

export const walk = async (drive, folderId, basePath, context) => {
    const files = await queryFiles(
        drive,
        toQuery({
            parentId: folderId,
        }),
        context,
    );
    
    const result = [];
    
    for (const file of files.map(toEntry)) {
        const path = join(basePath, file.name);
        
        result.push({
            ...file,
            path,
        });
        
        if (file.type === 'directory')
            result.push(...await walk(drive, file.id, path, context));
    }
    
    return result;
};
