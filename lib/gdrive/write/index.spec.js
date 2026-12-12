import {Readable} from 'node:stream';
import {gzipSync} from 'node:zlib';
import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {createMockDrive} from '../fixture/mock.js';
import write from './index.js';

const isMethodMatch = (name) => ({method}) => method === name;
const workPath = new URL('../fixture/work.gdrive', import.meta.url).pathname;

const files = {
    '/a.txt': 'old',
    '/dir': null,
};

const getMethods = (calls, name) => calls.filter(isMethodMatch(name));

test('redzip: gdrive: write: new file', async (t) => {
    const {
        overrides,
        calls,
        findByName,
    } = createMockDrive();
    
    await write(workPath, '/a.txt', Readable.from('hello'), {}, overrides);
    
    const [call] = getMethods(calls, 'create');
    const result = {
        requestBody: call.params.requestBody,
        fields: call.params.fields,
        content: findByName('a.txt').data.toString(),
    };
    
    const expected = {
        requestBody: {
            name: 'a.txt',
            parents: ['root'],
        },
        fields: 'id',
        content: 'hello',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: write: new file in a folder', async (t) => {
    const {
        overrides,
        calls,
        ids,
    } = createMockDrive({
        files,
    });
    
    await write(workPath, '/dir/b.txt', Readable.from('x'), {}, overrides);
    
    const [call] = getMethods(calls, 'create');
    
    t.deepEqual(call.params.requestBody.parents, [
        ids.get('/dir'),
    ]);
    t.end();
});

test('redzip: gdrive: write: existing file is replaced', async (t) => {
    const {
        overrides,
        calls,
        findByName,
    } = createMockDrive({
        files,
    });
    
    const {id} = findByName('a.txt');
    
    await write(workPath, '/a.txt', Readable.from('new'), {}, overrides);
    const result = {
        creates: getMethods(calls, 'create').length,
        fileId: getMethods(calls, 'update')[0].params.fileId,
        content: findByName('a.txt').data.toString(),
    };
    
    const expected = {
        creates: 0,
        fileId: id,
        content: 'new',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: write: unzip', async (t) => {
    const {overrides, findByName} = createMockDrive();
    const stream = Readable.from(gzipSync('hello'));
    
    await write(workPath, '/a.txt', stream, {
        unzip: true,
    }, overrides);
    const result = findByName('a.txt').data.toString();
    const expected = 'hello';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: gdrive: write: no options', async (t) => {
    const {overrides, findByName} = createMockDrive();
    
    await write(workPath, '/a.txt', Readable.from('hello'), undefined, overrides);
    const result = findByName('a.txt').data.toString();
    const expected = 'hello';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: gdrive: write: no stream makes a folder', async (t) => {
    const {overrides, calls} = createMockDrive();
    
    await write(workPath, '/Photos/', null, {}, overrides);
    
    const [call] = getMethods(calls, 'create');
    
    t.deepEqual(call.params, {
        requestBody: {
            name: 'Photos',
            parents: ['root'],
            mimeType: 'application/vnd.google-apps.folder',
        },
        fields: 'id',
    });
    t.end();
});

test('redzip: gdrive: write: folder that exists gives EEXIST', async (t) => {
    const {overrides} = createMockDrive({
        files,
    });
    
    const [error] = await tryToCatch(write, workPath, '/dir', null, {}, overrides);
    
    t.equal(error.code, 'EEXIST');
    t.end();
});

test('redzip: gdrive: write: missing parent gives ENOENT and no create', async (t) => {
    const {overrides, calls} = createMockDrive();
    
    const [error] = await tryToCatch(write, workPath, '/missing/a.txt', Readable.from('x'), {}, overrides);
    const result = {
        code: error.code,
        creates: getMethods(calls, 'create').length,
    };
    
    const expected = {
        code: 'ENOENT',
        creates: 0,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: write: missing parent of a folder gives ENOENT', async (t) => {
    const {overrides, calls} = createMockDrive();
    
    const [error] = await tryToCatch(write, workPath, '/missing/Photos/', null, {}, overrides);
    const result = {
        code: error.code,
        message: error.message,
        creates: getMethods(calls, 'create').length,
    };
    
    const expected = {
        code: 'ENOENT',
        message: `ENOENT: no such file or directory, mkdir '/missing'`,
        creates: 0,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: write: parent is a file gives ENOTDIR and no create', async (t) => {
    const {overrides, calls} = createMockDrive({
        files,
    });
    
    const [error] = await tryToCatch(write, workPath, '/a.txt/b.txt', Readable.from('x'), {}, overrides);
    
    const result = {
        code: error.code,
        creates: getMethods(calls, 'create').length,
    };
    
    const expected = {
        code: 'ENOTDIR',
        creates: 0,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: write: stream aimed at a folder gives EISDIR', async (t) => {
    const {overrides} = createMockDrive({
        files,
    });
    
    const [error] = await tryToCatch(write, workPath, '/dir', Readable.from('x'), {}, overrides);
    
    t.equal(error.code, 'EISDIR');
    t.end();
});

test('redzip: gdrive: write: root gives EISDIR', async (t) => {
    const {overrides} = createMockDrive();
    const [error] = await tryToCatch(write, workPath, '/', Readable.from('x'), {}, overrides);
    
    t.equal(error.code, 'EISDIR');
    t.end();
});

test('redzip: gdrive: write: native target gives ENOTSUP', async (t) => {
    const {overrides, add} = createMockDrive();
    
    add('root', {
        name: 'doc',
        mimeType: 'application/vnd.google-apps.document',
    });
    
    const [error] = await tryToCatch(write, workPath, '/doc', Readable.from('x'), {}, overrides);
    
    t.equal(error.code, 'ENOTSUP');
    t.end();
});

test('redzip: gdrive: write: two entries with one name give EEXIST', async (t) => {
    const {overrides, add} = createMockDrive();
    
    add('root', {
        name: 'dup',
    });
    
    add('root', {
        name: 'dup',
    });
    
    const [error] = await tryToCatch(write, workPath, '/dup', Readable.from('x'), {}, overrides);
    
    t.equal(error.code, 'EEXIST');
    t.end();
});

test('redzip: gdrive: write: failing upload is mapped', async (t) => {
    const mock = createMockDrive();
    
    const client = {
        files: {
            ...mock.client.files,
            create: stub().rejects(Object.assign(Error('unauthorized'), {
                status: 401,
            })),
        },
    };
    
    const [error] = await tryToCatch(write, workPath, '/a.txt', Readable.from('x'), {}, {
        drive: () => client,
        cache: new Map(),
    });
    
    t.equal(error.code, 'EACCES');
    t.end();
});

test('redzip: gdrive: write: stream error passes through', async (t) => {
    const {overrides} = createMockDrive();
    
    const stream = new Readable({
        read() {
            this.destroy(Error('boom'));
        },
    });
    
    const [error] = await tryToCatch(write, workPath, '/a.txt', stream, {}, overrides);
    
    t.equal(error.message, 'boom');
    t.end();
});
