import {Readable} from 'node:stream';
import {Buffer} from 'node:buffer';
import {sortify} from '@cloudcmd/sortify';
import {formatify} from '@cloudcmd/formatify';
import {openEntry} from '../load-entry/open-entry.js';

const {assign} = Object;

const toStat = ({type, name, size}) => ({
    name,
    size,
    date: 0,
    type,
    owner: 0,
    mode: type === 'directory' ? 0o755 : 0o644,
});

export const read = async (outerPath, innerPath, options = {}, overrides = {}) => {
    const {
        type,
        sort,
        order,
    } = options;
    
    const entry = await openEntry(outerPath, innerPath, 'open', overrides);
    
    if (entry.type === 'file') {
        const data = Buffer.from(entry.content);
        
        return assign(Readable.from([data]), {
            type: 'file',
            contentLength: data.length,
        });
    }
    
    const files = sortify({
        sort,
        order,
    }, entry.children.map(toStat));
    
    if (type === 'raw')
        return files;
    
    return formatify(files);
};
