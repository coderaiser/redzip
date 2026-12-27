import {Buffer} from 'node:buffer';
import {listRelations, findSource} from '../catalog/index.js';
import {decodeName} from '../file-name/index.js';
import {resolvePath} from '../resolve-path/index.js';
import {toFsError} from '../to-fs-error/index.js';
import {
    countRows,
    listFiles,
    findRow,
    toContent,
} from '../rows/index.js';

const extractSize = (total, {size}) => total + size;

const toDirectory = (name) => ({
    type: 'directory',
    name,
    size: 0,
});

const toFile = ({name, content}) => ({
    type: 'file',
    name,
    content,
    size: Buffer.byteLength(content),
});

const sum = (entries) => entries.reduce(extractSize, 0);

const directory = (name, children) => ({
    type: 'directory',
    name,
    size: sum(children),
    children,
});

const loaders = {
    directory: async (query, {limit}, source, {dir}) => {
        const count = await countRows(query, source);
        const files = await listFiles(query, source, {
            offset: 0,
            limit,
        });
        
        const children = files.map(toFile);
        
        if (count > limit)
            children.push(toDirectory('offset'));
        
        return directory(dir, children);
    },
    offset: async (query, {limit}, source, path, fail) => {
        const count = await countRows(query, source);
        
        if (count <= limit)
            throw fail();
        
        const children = [];
        
        for (let offset = limit; offset < count; offset += limit)
            children.push(toDirectory(String(offset)));
        
        return directory('offset', children);
    },
    page: async (query, {limit}, source, {offset}, fail) => {
        const count = await countRows(query, source);
        
        if (offset >= count)
            throw fail();
        
        const files = await listFiles(query, source, {
            offset,
            limit,
        });
        
        return directory(String(offset), files.map(toFile));
    },
    file: async (query, config, source, {file}, fail) => {
        const {length} = source.columns;
        const values = length && decodeName(file, length);
        
        if (!values)
            throw fail();
        
        const {row} = await findRow(query, source, values);
        
        if (!row)
            throw fail();
        
        return toFile({
            name: file,
            content: toContent(row),
        });
    },
};

export const loadEntry = async (query, config, innerPath, syscall) => {
    const path = resolvePath(innerPath, config.limit, syscall);
    
    if (path.type === 'root') {
        const names = await listRelations(query, config);
        return directory('', names.map(toDirectory));
    }
    
    const fail = () => toFsError('ENOENT', {
        syscall,
        path: innerPath,
    });
    
    const source = await findSource(query, config, path.dir);
    
    return await loaders[path.type](query, config, source, path, fail);
};
