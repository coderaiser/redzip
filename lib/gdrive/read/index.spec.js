import {test, stub} from 'supertape';
import {pullout} from 'pullout';
import {tryToCatch} from 'try-to-catch';
import {createMockDrive} from '../fixture/mock.js';
import read from './index.js';

const extractName = ({name}) => name;
const isGetMethod = ({method}) => method === 'get';
const workPath = new URL('../fixture/work.gdrive', import.meta.url).pathname;

const files = {
    '/a.txt': 'hello',
    '/dir': null,
    '/dir/b.txt': 'x',
};

test('redzip: gdrive: read: file content', async (t) => {
    const {overrides} = createMockDrive({
        files,
    });
    
    const stream = await read(workPath, '/a.txt', {}, overrides);
    const result = await pullout(stream);
    
    t.equal(result, 'hello');
    t.end();
});

test('redzip: gdrive: read: file stream has type and contentLength', async (t) => {
    const {overrides} = createMockDrive({
        files,
    });
    
    const {type, contentLength} = await read(workPath, '/a.txt', {}, overrides);
    
    const result = {
        type,
        contentLength,
    };
    
    const expected = {
        type: 'file',
        contentLength: 5,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: read: files.get gets alt media and responseType stream', async (t) => {
    const {
        overrides,
        calls,
        findByName,
    } = createMockDrive({
        files,
    });
    
    await read(workPath, '/a.txt', {}, overrides);
    
    const [call] = calls.filter(isGetMethod);
    const result = {
        params: call.params,
        options: call.options,
    };
    
    const expected = {
        params: {
            fileId: findByName('a.txt').id,
            alt: 'media',
        },
        options: {
            responseType: 'stream',
        },
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: read: folder gives list items', async (t) => {
    const {overrides} = createMockDrive({
        files,
    });
    
    const result = await read(workPath, '/dir', {
        type: 'raw',
    }, overrides);
    
    const expected = ['b.txt'];
    
    t.deepEqual(result.map(extractName), expected);
    t.end();
});

test('redzip: gdrive: read: folder passes sort and order', async (t) => {
    const {overrides} = createMockDrive({
        files: {
            '/b': 'b',
            '/a': 'a',
        },
    });
    
    const result = await read(workPath, '/', {
        type: 'raw',
        sort: 'name',
        order: 'desc',
    }, overrides);
    
    const expected = ['b', 'a'];
    
    t.deepEqual(result.map(({name}) => name), expected);
    t.end();
});

test('redzip: gdrive: read: no options', async (t) => {
    const {overrides} = createMockDrive({
        files,
    });
    
    const result = await read(workPath, '/dir', undefined, overrides);
    
    t.equal(result.length, 1);
    t.end();
});

test('redzip: gdrive: read: native file', async (t) => {
    const {overrides, add} = createMockDrive();
    
    add('root', {
        name: 'doc',
        mimeType: 'application/vnd.google-apps.document',
    });
    
    const [error] = await tryToCatch(read, workPath, '/doc', {}, overrides);
    
    t.equal(error.code, 'ENOTSUP');
    t.end();
});

test('redzip: gdrive: read: missing path', async (t) => {
    const {overrides} = createMockDrive();
    const [error] = await tryToCatch(read, workPath, '/missing', {}, overrides);
    
    t.equal(error.message, `ENOENT: no such file or directory, open '/missing'`);
    t.end();
});

test('redzip: gdrive: read: files.get error is mapped', async (t) => {
    const mock = createMockDrive({
        files,
    });
    
    const client = {
        files: {
            ...mock.client.files,
            get: stub().rejects(Object.assign(Error('not found'), {
                status: 404,
            })),
        },
    };
    
    const [error] = await tryToCatch(read, workPath, '/a.txt', {}, {
        drive: () => client,
        cache: new Map(),
    });
    
    t.equal(error.code, 'ENOENT');
    t.end();
});
