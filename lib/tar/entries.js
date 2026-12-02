import {createReadStream} from 'node:fs';
import {createGunzip} from 'node:zlib';
import {dirname} from 'node:path';
import {Buffer} from 'node:buffer';
import tar from 'tar-stream';
import bzip2Stream from 'unbzip2-stream';
import {pipe} from 'pipe-io';
import {tryToCatch} from 'try-to-catch';
import {wrapTarError, tagBzip2Error} from './detect.js';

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

export const listEntries = async (outerPath, {gzip, bzip2} = {}) => {
    const entries = [];
    
    await walk(outerPath, {gzip, bzip2}, (header) => {
        entries.push(toHeaderEntry(header));
    });
    
    return withImplicitDirs(entries);
};

export const readEntryContent = async (outerPath, targetName, {gzip, bzip2} = {}) => {
    let content;
    
    await walk(outerPath, {gzip, bzip2}, (header, chunks) => {
        if (toPosixName(header.name) === targetName)
            content = Buffer.concat(chunks);
    });
    
    return content;
};

async function walk(outerPath, {gzip, bzip2}, onEntry) {
    const extract = tar.extract();
    
    extract.on('entry', async (header, stream, next) => {
        const chunks = await toChunks(stream);
        
        onEntry(header, chunks);
        next();
    });
    
    const streams = toReadStreams(outerPath, extract, {
        gzip,
        bzip2,
    });
    
    const [error] = await tryToCatch(pipe, streams);
    
    if (error)
        throw wrapTarError(outerPath, error, {
            gzip,
            bzip2,
        });
}

function toReadStreams(outerPath, extract, {gzip, bzip2}) {
    if (bzip2)
        return [
            createReadStream(outerPath),
            tagBzip2Error(bzip2Stream()),
            extract,
        ];
    
    if (gzip)
        return [
            createReadStream(outerPath),
            createGunzip(),
            extract,
        ];
    
    return [
        createReadStream(outerPath),
        extract,
    ];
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
