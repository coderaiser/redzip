import {
    createReadStream,
    createWriteStream,
} from 'node:fs';
import {createGzip, createGunzip} from 'node:zlib';
import {
    rename as _rename,
    unlink,
} from 'node:fs/promises';
import {posix} from 'node:path';
import {Buffer} from 'node:buffer';
import tar from 'tar-stream';
import pipe from 'pipe-io';
import {tryToCatch} from 'try-to-catch';
import {wrapTarError} from '../detect.js';

const {assign} = Object;
const {join, dirname} = posix;

const toTmpName = (gzip) => `.redzip-${Math
    .random()
    .toString(36)
    .slice(2)}.tar${gzip ? '.gz' : ''}`;

const stripSlashes = (name) => name.replace(/^\/|\/$/g, '');

const isInside = (name) => (header) => {
    const current = stripSlashes(header.name);
    
    return current === name || current.startsWith(`${name}/`);
};

const toBuffer = async (stream) => {
    const chunks = [];
    
    for await (const chunk of stream)
        chunks.push(Buffer.from(chunk));
    
    return Buffer.concat(chunks);
};

const createEnoent = (path) => {
    const error = Error(`ENOENT: no such file or directory, unlink '${path}'`);
    
    return assign(error, {
        code: 'ENOENT',
        path,
    });
};

export default async (outerPath, innerPath, stream, options = {}, {gzip} = {}) => {
    const {rename = _rename, remove} = options;
    const name = stripSlashes(innerPath);
    const isTarget = isInside(name);
    const tmpPath = join(dirname(outerPath), toTmpName(gzip));
    const content = stream ? await toBuffer(stream) : null;
    
    const extract = tar.extract();
    const pack = tar.pack();
    
    let found = false;
    
    extract.on('entry', (header, entryStream, next) => {
        if (isTarget(header)) {
            found = true;
            entryStream.resume();
            entryStream.on('end', next);
            
            return;
        }
        
        entryStream.pipe(pack.entry(header, next));
    });
    
    extract.on('finish', () => {
        if (!remove && content)
            pack.entry({
                name,
            }, content);
        
        if (!remove && !content)
            pack.entry({
                name,
                type: 'directory',
            });
        
        pack.finalize();
    });
    
    const readStreams = gzip
        ? [
            createReadStream(outerPath),
            createGunzip(),
            extract,
        ]
        : [
            createReadStream(outerPath),
            extract,
        ];
    
    const writeStreams = gzip
        ? [pack, createGzip(), createWriteStream(tmpPath)]
        : [pack, createWriteStream(tmpPath)];
    
    const [error] = await tryToCatch(Promise.all.bind(Promise), [
        pipe(readStreams),
        pipe(writeStreams),
    ]);
    
    if (error) {
        await unlink(tmpPath);
        throw wrapTarError(outerPath, error, {
            gzip,
        });
    }
    
    if (remove && !found) {
        await unlink(tmpPath);
        throw createEnoent(innerPath);
    }
    
    await rename(tmpPath, outerPath);
};
