import {sortify} from '@cloudcmd/sortify';
import {formatify} from '@cloudcmd/formatify';
import {toQuery} from '../to-query/index.js';
import {toEntry} from '../to-entry/index.js';
import {queryFiles} from '../query-files/index.js';

const ifRaw = (type, fn, a) => type === 'raw' ? a : fn(a);

const toListItem = ({name, size, date, mode, owner, type}) => ({
    name,
    size,
    date,
    mode,
    owner,
    type,
});

export const listFolder = async (drive, folderId, {type, sort, order}, context) => {
    const files = await queryFiles(
        drive,
        toQuery({
            parentId: folderId,
        }),
        context,
    );
    
    const items = files
        .map(toEntry)
        .map(toListItem);
    
    const sorted = sortify({
        sort,
        order,
    }, items);
    
    return ifRaw(type, formatify, sorted);
};
