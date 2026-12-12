import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {createMockDrive} from '../fixture/mock.js';
import {findChild, findEntry} from './index.js';

const files = {
    '/a.txt': 'hello',
    '/dir': null,
    '/dir/b.txt': 'x',
    '/dir/sub': null,
    '/dir/sub/c.txt': 'yy',
};

test('redzip: gdrive: find-entry: root', async (t) => {
    const {client} = createMockDrive({
        files,
    });
    
    const {id, type} = await findEntry(client, '/');
    
    const result = {
        id,
        type,
    };
    
    const expected = {
        id: 'root',
        type: 'directory',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: find-entry: one level', async (t) => {
    const {client} = createMockDrive({
        files,
    });
    
    const {name, type, size} = await findEntry(client, '/a.txt');
    
    const result = {
        name,
        type,
        size,
    };
    
    const expected = {
        name: 'a.txt',
        type: 'file',
        size: 5,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: find-entry: three levels', async (t) => {
    const {client} = createMockDrive({
        files,
    });
    
    const {name, size} = await findEntry(client, '/dir/sub/c.txt');
    
    const result = {
        name,
        size,
    };
    
    const expected = {
        name: 'c.txt',
        size: 2,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: find-entry: trailing slash', async (t) => {
    const {client} = createMockDrive({
        files,
    });
    
    const {name, type} = await findEntry(client, '/dir/');
    
    const result = {
        name,
        type,
    };
    
    const expected = {
        name: 'dir',
        type: 'directory',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: find-entry: missing segment', async (t) => {
    const {client} = createMockDrive({
        files,
    });
    
    const [error] = await tryToCatch(findEntry, client, '/dir/missing', 'open');
    
    const result = {
        code: error.code,
        message: error.message,
    };
    
    const expected = {
        code: 'ENOENT',
        message: `ENOENT: no such file or directory, open '/dir/missing'`,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: find-entry: default syscall is stat', async (t) => {
    const {client} = createMockDrive();
    const [error] = await tryToCatch(findEntry, client, '/missing');
    
    t.equal(error.message, `ENOENT: no such file or directory, stat '/missing'`);
    t.end();
});

test('redzip: gdrive: find-entry: name with other letter case is not found', async (t) => {
    const {client} = createMockDrive({
        files: {
            '/A.txt': 'x',
        },
    });
    
    const [error] = await tryToCatch(findEntry, client, '/a.txt');
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: gdrive: find-entry: two entries with one name', async (t) => {
    const {client, add} = createMockDrive();
    
    add('root', {
        name: 'dup',
    });
    
    add('root', {
        name: 'dup',
    });
    
    const [error] = await tryToCatch(findEntry, client, '/dup');
    
    t.equal(error.code, 'EEXIST');
    t.end();
});

test('redzip: gdrive: find-entry: path goes through a file', async (t) => {
    const {client} = createMockDrive({
        files,
    });
    
    const [error] = await tryToCatch(findEntry, client, '/a.txt/b');
    
    t.equal(error.code, 'ENOTDIR');
    t.end();
});

test('redzip: gdrive: find-entry: a 401 error gives EACCES', async (t) => {
    const client = {
        files: {
            list: stub().rejects(Object.assign(Error('unauthorized'), {
                status: 401,
            })),
        },
    };
    
    const [error] = await tryToCatch(findEntry, client, '/a.txt');
    
    t.equal(error.code, 'EACCES');
    t.end();
});

test('redzip: gdrive: find-entry: findChild returns null when no entry exists', async (t) => {
    const {client} = createMockDrive();
    
    const result = await findChild(client, 'root', 'missing', {
        syscall: 'stat',
        path: '/missing',
    });
    
    t.notOk(result);
    t.end();
});

test('redzip: gdrive: find-entry: trashed entry is not found', async (t) => {
    const {
        client,
        calls,
        findByName,
    } = createMockDrive({
        files: {
            '/a.txt': 'x',
        },
    });
    
    await client.files.update({
        fileId: findByName('a.txt').id,
        requestBody: {
            trashed: true,
        },
    });
    
    const [error] = await tryToCatch(findEntry, client, '/a.txt');
    
    const result = {
        code: error.code,
        calls: calls.length,
    };
    
    const expected = {
        code: 'ENOENT',
        calls: 2,
    };
    
    t.deepEqual(result, expected);
    t.end();
});
