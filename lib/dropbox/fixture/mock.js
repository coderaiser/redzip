import {Buffer} from 'node:buffer';
import {posix} from 'node:path';
import {Readable, Writable} from 'node:stream';

const {dirname, basename} = posix;

export const createMockDropbox = ({token = 'fake-token', files = {}} = {}) => {
    const store = new Map();

    for (const [path, data] of Object.entries(files))
        store.set(path, data === null ? null : Buffer.from(data));

    const check = (a) => {
        if (a !== token)
            throw Error('invalid_access_token/');
    };

    const readDir = async (a, path) => {
        check(a);

        if (path !== '/' && !store.has(path))
            throw Error('path/not_found/..');

        if (path !== '/' && store.get(path) !== null)
            throw Error('path/not_folder/..');

        const matches = [];

        for (const [key, data] of store)
            if (dirname(key) === path)
                matches.push({
                    name: basename(key),
                    size: data ? data.length : 0,
                    date: 0,
                    mode: '',
                    owner: '',
                    type: data === null ? 'directory' : 'file',
                });

        return {
            path,
            files: matches,
        };
    };

    const createReadStream = (a, path) => {
        check(a);
        return Readable.from([store.get(path)]);
    };

    const createWriteStream = (a, path) => {
        check(a);
        const chunks = [];

        return new Writable({
            write(chunk, encoding, callback) {
                chunks.push(chunk);
                callback();
            },
            final(callback) {
                store.set(path, Buffer.concat(chunks));
                callback();
            },
        });
    };

    const mkdir = async (a, path) => {
        check(a);
        store.set(path, null);
    };

    const remove = async (a, path) => {
        check(a);

        for (const key of store.keys())
            if (key === path || key.startsWith(`${path}/`))
                store.delete(key);
    };

    return {
        store,
        readDir,
        createReadStream,
        createWriteStream,
        mkdir,
        remove,
    };
};
