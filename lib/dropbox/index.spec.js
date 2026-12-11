import {Readable} from 'node:stream';
import {test} from 'supertape';
import {pullout} from 'pullout';
import {tryToCatch} from 'try-to-catch';
import {createMockDropbox} from './fixture/mock.js';
import {
    read,
    readSize,
    readStat,
    write,
    remove,
    list,
} from './index.js';

const workPath = new URL('fixture/work.dropbox', import.meta.url).pathname;
const otherPath = new URL('fixture/other.dropbox', import.meta.url).pathname;

const createOverrides = () => {
    const {
        readDir,
        createReadStream,
        createWriteStream,
        mkdir,
        remove: removeFn,
    } = createMockDropbox();
    
    return {
        readDir,
        createReadStream,
        createWriteStream,
        mkdir,
        remove: removeFn,
    };
};

test('redzip: dropbox: index: write then read back', async (t) => {
    const overrides = createOverrides();
    
    await write(workPath, '/a.txt', Readable.from('hello'), {}, overrides);
    
    const stream = await read(workPath, '/a.txt', {}, overrides);
    const content = await pullout(stream);
    
    t.equal(content, 'hello');
    t.end();
});

test('redzip: dropbox: index: readStat after write', async (t) => {
    const overrides = createOverrides();
    
    await write(workPath, '/a.txt', Readable.from('hello'), {}, overrides);
    
    const stat = await readStat(workPath, '/a.txt', overrides);
    const result = {
        type: stat.type,
        size: stat.size,
    };
    
    const expected = {
        type: 'file',
        size: 5,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox: index: readSize raw after write', async (t) => {
    const overrides = createOverrides();
    
    await write(workPath, '/a.txt', Readable.from('hello'), {}, overrides);
    
    const size = await readSize(workPath, '/a.txt', {
        type: 'raw',
    }, overrides);
    
    t.equal(size, 5);
    t.end();
});

test('redzip: dropbox: index: list after write', async (t) => {
    const overrides = createOverrides();
    
    await write(workPath, '/a.txt', Readable.from('hello'), {}, overrides);
    
    const entries = await list(workPath, '/a.txt', overrides);
    
    t.equal(entries.length, 1);
    t.end();
});

test('redzip: dropbox: index: write, remove, then read fails with ENOENT', async (t) => {
    const overrides = createOverrides();
    
    await write(workPath, '/a.txt', Readable.from('hello'), {}, overrides);
    await remove(workPath, '/a.txt', overrides);
    
    const [error] = await tryToCatch(read, workPath, '/a.txt', {}, overrides);
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: dropbox: index: write with no stream creates a folder, read returns empty', async (t) => {
    const overrides = createOverrides();
    
    await write(workPath, '/Photos/', null, {}, overrides);
    const result = await read(workPath, '/Photos', {}, overrides);
    const expected = [];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox: index: wrong token against the mock rejects', async (t) => {
    const {readDir} = createMockDropbox({
        token: 'real-token',
    });
    
    const [error] = await tryToCatch(read, workPath, '/a.txt', {}, {
        readDir,
    });
    
    t.equal(error.message, 'invalid_access_token/');
    t.end();
});

test('redzip: dropbox: index: cross-account copy, read from one account, write to another', async (t) => {
    const src = createMockDropbox({
        token: 'fake-token',
        files: {
            '/a.txt': 'hello',
        },
    });
    
    const dst = createMockDropbox({
        token: 'other-token',
    });
    
    const stream = await read(workPath, '/a.txt', {}, {
        readDir: src.readDir,
        createReadStream: src.createReadStream,
    });
    
    await write(otherPath, '/a.txt', stream, {}, {
        createWriteStream: dst.createWriteStream,
    });
    const result = dst.store.get('/a.txt').toString();
    const expected = 'hello';
    
    t.equal(result, expected);
    t.end();
});
