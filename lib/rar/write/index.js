import {Buffer} from 'node:buffer';
import {
    writeFile as _writeFile,
    rename as _rename,
    rm,
} from 'node:fs/promises';
import {join, dirname} from 'node:path';
import {RarWriter} from '@bitplane/rars';
import {tryToCatch} from 'try-to-catch';
import {
    open,
    findEntry,
    stripSlashes,
    toForwardSlash,
} from '../archive.js';

const toTmpName = () => {
    const sliceValue = Math
        .random()
        .toString(36)
        .slice(2);
    
    return `.redzip-${sliceValue}.rar`;
};

const isSelfOrChild = (name) => (entry) => {
    const current = toForwardSlash(entry.name);
    
    return current === name || current.startsWith(`${name}/`);
};

const toEntryName = (entry) => entry.name;

const readStream = async (stream) => {
    const chunks = [];
    
    for await (const chunk of stream)
        chunks.push(Buffer.from(chunk));
    
    return Buffer.concat(chunks);
};

export default async (outerPath, innerPath, stream, options = {}) => {
    const {
        rename = _rename,
        writeFile = _writeFile,
        remove,
    } = options;
    
    const name = stripSlashes(innerPath);
    const tmpPath = join(dirname(outerPath), toTmpName());
    
    const archive = await open(outerPath);
    
    if (remove)
        findEntry(archive, name, 'unlink');
    
    const writer = await RarWriter.fromArchive(archive);
    
    for (const entryName of archive.entries
        .filter(isSelfOrChild(name))
        .map(toEntryName))
        writer.remove(entryName);
    
    if (!remove && stream)
        writer.add(name, await readStream(stream));
    else if (!remove)
        writer.addDirectory(name);
    
    const bytes = await writer.bytes();
    const [writeError] = await tryToCatch(writeFile, tmpPath, bytes);
    
    if (writeError) {
        await rm(tmpPath, {
            force: true,
        });
        throw writeError;
    }
    
    await rename(tmpPath, outerPath);
};
