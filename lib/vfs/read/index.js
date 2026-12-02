import {Buffer} from 'node:buffer';
import {normalize} from 'node:path';
import {Readable} from 'node:stream';
import {addSlashToEnd} from 'format-io';
import _redfs from '../../redfs.js';

const {assign} = Object;
const {stringify} = JSON;
const isString = (a) => typeof a === 'string';

const preparePath = (a, b) => normalize(
    addSlashToEnd(a).replace(b, '/'),
);

const isPipeable = (a) => typeof a.pipe === 'function';

// some backends (fat, tar, rar) return a buffer, not a stream, for files;
// wrap it so every backend honors the documented pipeable-stream contract
const toFileStream = (content) => {
    if (isPipeable(content))
        return content;
    
    return assign(Readable.from([content]), {
        type: 'file',
        contentLength: content.contentLength,
    });
};

export const read = async (path, options = {}) => {
    const {
        root = '/',
        order = 'asc',
        sort = 'name',
        type,
        redfs = _redfs,
        realpath,
    } = options;
    
    validate({
        path,
        type,
        sort,
        order,
    });
    
    const [vfs, outerPath, innerPath] = redfs(path);
    
    const content = await vfs.read(outerPath, innerPath, {
        type,
        sort,
        order,
        realpath,
    });
    
    const currentPath = preparePath(path, root);
    
    if (content.type === 'file')
        return toFileStream(content);
    
    const files = content;
    
    const str = stringify({
        path: currentPath,
        files,
    }, null, 4);
    
    const stream = Readable.from(str);
    
    assign(stream, {
        type: 'directory',
        path: currentPath,
        contentLength: Buffer.byteLength(str),
        files,
    });
    
    return stream;
};

function validate({path, type, sort, order}) {
    if (!isString(path))
        throw Error('path should be string!');
    
    if (type && !isString(type))
        throw Error('type should be a string or not to be defined!');
    
    if (sort && !isString(sort))
        throw Error('sort should be a string!');
    
    if (order && !/^(asc|desc)$/.test(order))
        throw Error('order can be "asc" or "desc" only!');
}
