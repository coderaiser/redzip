import {createReadStream} from 'node:fs';
import {createGunzip} from 'node:zlib';
import {dirname} from 'node:path';
import {Buffer} from 'node:buffer';
import tar from 'tar-stream';
import pipe from 'pipe-io';
import {tryToCatch} from 'try-to-catch';
import {wrapTarError} from './detect.js';

const toPosixName = (name) => name.replace(/\/$/, '');
const toNameEntry = (entry) => [entry.name, entry];
const isNotRoot = (dir) => dir !== '.' && dir !== '/';

const toHeaderEntry = (header) => ({
    name: toPosixName(header.name),
    type: header.type === 'directory' ? 'directory' : 'file',
    size: header.size,
    mode: header.mode,
    date: header.mtime,
});

const toChunks = async (stream) => {
    const chunks = [];
    
    for await (const chunk of stream)
        chunks.push(chunk);
    
    return chunks;
};

export const listEntries = async (outerPath, {gzip} = {}) => {
    const entries = [];
    
    await walk(outerPath, {gzip}, (header) => {
        entries.push(toHeaderEntry(header));
    });
    
    return withImplicitDirs(entries);
};

export const readEntryContent = async (outerPath, targetName, {gzip} = {}) => {
    let content;
    
    await walk(outerPath, {gzip}, (header, chunks) => {
        if (toPosixName(header.name) === targetName)
            content = Buffer.concat(chunks);
    });
    
    return content;
};

async function walk(outerPath, {gzip}, onEntry) {
    const extract = tar.extract();
    
    extract.on('entry', async (header, stream, next) => {
        const chunks = await toChunks(stream);
        
        onEntry(header, chunks);
        next();
    });
    
    const streams = gzip
        ? [
            createReadStream(outerPath),
            createGunzip(),
            extract,
        ]
        : [
            createReadStream(outerPath),
            extract,
        ];
    
    const [error] = await tryToCatch(pipe, streams);
    
    if (error)
        throw wrapTarError(outerPath, error, {
            gzip,
        });
}

function withImplicitDirs(entries) {
    const byName = new Map(entries.map(toNameEntry));
    
    for (const entry of entries) {
        let dir = dirname(entry.name);
        
        while (isNotRoot(dir) && !byName.has(dir)) {
            byName.set(dir, {
                name: dir,
                type: 'directory',
                size: 0,
                mode: 0o755,
            });
            dir = dirname(dir);
        }
    }
    
    return [...byName.values()];
}
