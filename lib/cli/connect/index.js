import {extname} from 'node:path';
import {
    readFile as _readFile,
    writeFile as _writeFile,
    rename as _rename,
} from 'node:fs/promises';
import {authorize as authorizeDropbox} from '#dropbox/auth';
import {authorize as authorizeGdrive} from '#gdrive/auth';

const authorizers = {
    '.dropbox': authorizeDropbox,
    '.gdrive': authorizeGdrive,
};

export const connect = async (path, overrides = {}) => {
    const {
        readFile = _readFile,
        writeFile = _writeFile,
        rename = _rename,
    } = overrides;
    
    const authorize = overrides.authorize || authorizers[extname(path)];
    
    if (!authorize)
        throw Error(`connect: unsupported extension "${extname(path)}", expected .dropbox or .gdrive`);
    
    const raw = await readFile(path, 'utf8');
    const current = JSON.parse(raw);
    const patch = await authorize(current, overrides);
    
    const next = {
        ...current,
        ...patch,
    };
    
    const tmpPath = `${path}.tmp`;
    
    await writeFile(tmpPath, JSON.stringify(next, null, 4));
    await rename(tmpPath, path);
};
