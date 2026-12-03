import {
    createReadStream,
    createWriteStream,
} from 'node:fs';
import {createGzip, createGunzip} from 'node:zlib';
import {posix} from 'node:path';
import {Buffer} from 'node:buffer';
import {
    rename as _rename,
    unlink,
    rm,
    writeFile as _writeFile,
} from 'node:fs/promises';
import tar from 'tar-stream';
import BZip2 from 'bzip2-wasm';
import bzip2Stream from 'unbzip2-stream';
import {pipe} from 'pipe-io';
import {tryToCatch} from 'try-to-catch';
import {wrapTarError, tagBzip2Error} from '../detect.js';
import {pulloutWithLimit} from '../../pullout-limit.js';

const {assign} = Object;
const {join, dirname} = posix;

const toExtension = ({gzip, bzip2}) => {
    if (gzip)
        return '.tar.gz';
    
    if (bzip2)
        return '.tar.bz2';
    
    return '.tar';
};

const toTmpName = (types) => `.redzip-${Math
    .random()
    .toString(36)
    .slice(2)}${toExtension(types)}`;

let bzip2Instance;

const getBzip2 = async () => {
    if (!bzip2Instance) {
        const bzip2 = new BZip2();
        
        await bzip2.init();
        bzip2Instance = bzip2;
    }
    
    return bzip2Instance;
};

const rebuildBzip2 = async (outerPath, {extract, pack, limit}) => {
    const source = createReadStream(outerPath);
    
    const reading = async () => {
        const [error] = await tryToCatch(pipe, [source, tagBzip2Error(bzip2Stream()), extract]);
        
        // pack never gets finalized when reading fails, so drain would wait forever
        if (error)
            pack.destroy();
        
        return error;
    };
    
    const pulling = async () => {
        const [error, buffer] = await tryToCatch(pulloutWithLimit, outerPath, pack, {
            limit,
        });
        
        // reading would stall on a backpressured pack when the limit is reached
        if (error) {
            source.destroy();
            extract.destroy();
        }
        
        return [error, buffer];
    };
    
    const [readError, [limitError, buffer]] = await Promise.all([
        reading(),
        pulling(),
    ]);
    
    const [error] = [readError, limitError].filter(Boolean);
    
    if (error)
        return [
            limitError?.code === 'EFBIG'
                ? limitError
                : wrapTarError(outerPath, error, {
                    bzip2: true,
                }),
        ];
    
    return [null, buffer];
};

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

export default async (outerPath, innerPath, stream, options = {}, {gzip, bzip2} = {}) => {
    const {
        rename = _rename,
        writeFile = _writeFile,
        remove,
    } = options;
    
    const name = stripSlashes(innerPath);
    const isTarget = isInside(name);
    
    const tmpPath = join(dirname(outerPath), toTmpName({
        gzip,
        bzip2,
    }));
    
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
    
    if (bzip2) {
        const [error, tarBuffer] = await rebuildBzip2(outerPath, {
            extract,
            pack,
            limit: options.limit,
        });
        
        if (error)
            throw error;
        
        if (remove && !found)
            throw createEnoent(innerPath);
        
        const bzip2Lib = await getBzip2();
        const compressed = bzip2Lib.compress(tarBuffer);
        const [writeError] = await tryToCatch(writeFile, tmpPath, compressed);
        
        if (writeError) {
            await rm(tmpPath, {
                force: true,
            });
            throw writeError;
        }
        
        await rename(tmpPath, outerPath);
        
        return;
    }
    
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
