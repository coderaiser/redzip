import {Buffer} from 'node:buffer';
import {Readable} from 'node:stream';

const FOLDER = 'application/vnd.google-apps.folder';
const NATIVE = 'application/vnd.google-apps.';
const QUERY = /^'(.+)' in parents and trashed = false(?: and name = '((?:[^'\\]|\\.)*)')?$/;

const unescape = (a) => a.replace(/\\(.)/g, '$1');
const lower = (a) => a.toLowerCase();
const toError = (status, message) => Object.assign(Error(message), {
    status,
});

const readAll = async (stream) => {
    const chunks = [];

    for await (const chunk of stream)
        chunks.push(Buffer.from(chunk));

    return Buffer.concat(chunks);
};

const toResource = ({id, name, mimeType, data, modifiedTime}) => {
    const resource = {
        id,
        name,
        mimeType,
        modifiedTime,
    };

    if (mimeType.startsWith(NATIVE))
        return resource;

    return {
        ...resource,
        size: String(data.length),
    };
};

export const createMockDrive = ({files = {}, pageSize = 2} = {}) => {
    const store = new Map();
    const calls = [];
    let counter = 0;

    const add = (parentId, {name, mimeType = 'text/plain', data = ''}) => {
        counter += 1;

        const id = `id-${counter}`;

        store.set(id, {
            id,
            name,
            mimeType,
            parents: [parentId],
            data: Buffer.from(data),
            trashed: false,
            modifiedTime: '2026-01-01T00:00:00.000Z',
        });

        return id;
    };

    const ids = new Map([
        ['/', 'root'],
    ]);

    const paths = Object
        .keys(files)
        .sort((a, b) => a.split('/').length - b.split('/').length);

    for (const path of paths) {
        const parts = path.split('/');
        const name = parts.pop();
        const parentId = ids.get(parts.join('/') || '/');
        const data = files[path];

        const id = add(parentId, data === null ? {
            name,
            mimeType: FOLDER,
        } : {
            name,
            data,
        });

        ids.set(path, id);
    }

    const list = async ({q, pageToken = '0'}) => {
        calls.push({
            method: 'list',
            params: {
                q,
                pageToken,
            },
        });

        const match = QUERY.exec(q);

        if (!match)
            throw toError(400, `bad query: ${q}`);

        const [, parentId, escaped] = match;
        const name = escaped === undefined ? undefined : unescape(escaped);

        const all = [...store.values()].filter((entry) => {
            if (!entry.parents.includes(parentId) || entry.trashed)
                return false;

            return name === undefined || lower(entry.name) === lower(name);
        });

        const start = Number(pageToken);
        const next = start + pageSize;

        return {
            data: {
                files: all.slice(start, next).map(toResource),
                nextPageToken: next < all.length ? String(next) : undefined,
            },
        };
    };

    const get = async (params, options) => {
        calls.push({
            method: 'get',
            params,
            options,
        });

        const entry = store.get(params.fileId);

        if (!entry || entry.trashed)
            throw toError(404, 'File not found');

        return {
            data: Readable.from([entry.data]),
        };
    };

    const create = async (params) => {
        calls.push({
            method: 'create',
            params,
        });

        const {requestBody, media} = params;
        const [parentId] = requestBody.parents;
        const data = media ? await readAll(media.body) : '';

        const id = add(parentId, {
            name: requestBody.name,
            mimeType: requestBody.mimeType,
            data,
        });

        return {
            data: {
                id,
            },
        };
    };

    const update = async (params) => {
        calls.push({
            method: 'update',
            params,
        });

        const {fileId, requestBody = {}, media} = params;
        const entry = store.get(fileId);

        if (!entry)
            throw toError(404, 'File not found');

        if (media)
            entry.data = await readAll(media.body);

        if (requestBody.trashed)
            entry.trashed = true;

        return {
            data: {
                id: fileId,
            },
        };
    };

    const client = {
        files: {
            list,
            get,
            create,
            update,
        },
    };

    const findByName = (name) => [...store.values()].find((entry) => entry.name === name);

    return {
        store,
        calls,
        add,
        ids,
        client,
        findByName,
        overrides: {
            drive: () => client,
            cache: new Map(),
        },
    };
};
