import {posix} from 'node:path';
import {readFile} from 'node:fs/promises';
import {Buffer} from 'node:buffer';
import {tryCatch} from 'try-catch';
import {tryToCatch} from 'try-to-catch';
import {FatFsResult} from 'fatfs-wasm';
import format from 'format-io';
import {loadDisk, saveDisk} from './disk-io.js';
import {assertFatImage} from './detect.js';

const {join, dirname} = posix;
const {assign} = Object;

const isNoFile = (e) => e && (e.result === FatFsResult.NO_FILE || e.result === FatFsResult.NO_PATH);
const isNoPath = (e) => e && e.result === FatFsResult.NO_PATH;
const isExist = (e) => e && e.result === FatFsResult.EXIST;
const isNotEmpty = (e) => e && e.result === FatFsResult.DENIED;

const createEnoent = (innerPath, verb) => {
    const error = Error(`ENOENT: no such file or directory, ${verb} '${innerPath}'`);
    
    assign(error, {
        code: 'ENOENT',
        path: innerPath,
    });
    
    return error;
};

const load = async (outerPath) => {
    const [error, loaded] = await tryToCatch(loadDisk, outerPath);
    
    if (!error)
        return loaded;
    
    if (error.result === FatFsResult.NO_FILESYSTEM)
        await assertFatImage(outerPath, new Uint8Array(await readFile(outerPath)));
    
    throw error;
};

const ROOT = {
    name: '',
    size: 0,
    date: new Date(0),
    isDirectory: true,
    isReadOnly: false,
};

const statPath = (disk, path) => {
    if (path === '/')
        return ROOT;
    
    return disk.stat(path);
};

const toStatType = (info) => info.isDirectory ? 'dir' : 'file';
const toMode = (info) => info.isDirectory ? 0o755 : info.isReadOnly ? 0o444 : 0o644;

export const readStat = async (outerPath, innerPath) => {
    const {disk} = await load(outerPath);
    const [statError, info] = tryCatch(statPath, disk, innerPath);
    
    if (statError) {
        if (isNoFile(statError))
            throw createEnoent(innerPath, 'stat');
        
        throw statError;
    }
    
    return {
        type: toStatType(info),
        name: info.name,
        size: info.size,
        date: info.date,
        owner: 0,
        mode: toMode(info),
    };
};

export const list = async (outerPath, innerPath) => {
    const loaded = await load(outerPath);
    
    return walkList(loaded.disk, outerPath, innerPath || '/');
};

function walkList(disk, outerPath, path) {
    const paths = [];
    const dir = disk.openDir(path);
    
    for (const info of dir) {
        const entryPath = join(path, info.name);
        
        paths.push(join(outerPath, entryPath));
        
        if (info.isDirectory)
            paths.push(...walkList(disk, outerPath, entryPath));
    }
    
    dir.close();
    
    return paths;
}

export const read = async (outerPath, innerPath, options = {}) => {
    const {sort, order} = options;
    
    const {disk} = await load(outerPath);
    const [statError, info] = tryCatch(statPath, disk, innerPath);
    
    if (statError) {
        if (isNoFile(statError))
            throw createEnoent(innerPath, 'open');
        
        throw statError;
    }
    
    if (!info.isDirectory) {
        const content = disk.readFile(innerPath);
        
        assign(content, {
            type: 'file',
            contentLength: content.length,
        });
        
        return content;
    }
    
    const dir = disk.openDir(innerPath);
    const names = [];
    
    for (const entry of dir) {
        names.push({
            name: entry.name,
            size: entry.size,
            date: entry.date,
            type: toStatType(entry),
            owner: 0,
        });
    }
    
    dir.close();
    
    return sortNames(names, {
        sort,
        order,
    });
};

export const readSize = async (outerPath, innerPath, options = {}) => {
    const {type} = options;
    const loaded = await load(outerPath);
    
    const sum = sumSize(loaded.disk, innerPath || '/');
    
    if (type === 'raw')
        return sum;
    
    return format.size(sum);
};

function sumSize(disk, path) {
    let sum = 0;
    const dir = disk.openDir(path);
    
    for (const info of dir) {
        if (info.isDirectory)
            sum += sumSize(disk, join(path, info.name));
        else
            sum += info.size;
    }
    
    dir.close();
    
    return sum;
}

export const write = async (outerPath, innerPath, stream) => {
    const {disk, data} = await load(outerPath);
    
    if (!stream) {
        mkdirp(disk, innerPath);
        await saveDisk(outerPath, data);
        
        return;
    }
    
    const chunks = [];
    
    for await (const chunk of stream)
        chunks.push(Buffer.from(chunk));
    
    const content = Buffer.concat(chunks);
    const writeFile = disk.writeFile.bind(disk);
    const unlink = disk.unlink.bind(disk);
    
    tryCatch(unlink, innerPath);
    
    const [writeError] = tryCatch(writeFile, innerPath, content);
    
    if (writeError) {
        if (!isNoPath(writeError))
            throw writeError;
        
        mkdirp(disk, dirname(innerPath));
        disk.writeFile(innerPath, content);
    }
    
    await saveDisk(outerPath, data);
};

function mkdirp(disk, path) {
    if (!path || path === '/')
        return;
    
    const mkdir = disk.mkdir.bind(disk);
    const [error] = tryCatch(mkdir, path);
    
    if (!error)
        return;
    
    if (isExist(error))
        return;
    
    if (isNoPath(error)) {
        mkdirp(disk, dirname(path));
        disk.mkdir(path);
        
        return;
    }
    
    throw error;
}

export const remove = async (outerPath, innerPath) => {
    const {disk, data} = await load(outerPath);
    
    removeRecursive(disk, innerPath);
    await saveDisk(outerPath, data);
};

function removeRecursive(disk, innerPath) {
    const unlink = disk.unlink.bind(disk);
    const [unlinkError] = tryCatch(unlink, innerPath);
    
    if (!unlinkError)
        return;
    
    if (isNoFile(unlinkError))
        throw createEnoent(innerPath, 'open');
    
    if (!isNotEmpty(unlinkError))
        throw unlinkError;
    
    const dir = disk.openDir(innerPath);
    const names = [];
    
    for (const info of dir)
        names.push(info.name);
    
    dir.close();
    
    for (const name of names)
        removeRecursive(disk, join(innerPath, name));
    
    disk.unlink(innerPath);
}

function sortNames(names, {sort = 'name', order = 'asc'}) {
    const dir = order === 'desc' ? -1 : 1;
    
    return names.toSorted((a, b) => a[sort] > b[sort] ? dir : a[sort] < b[sort] ? -dir : 0);
}
