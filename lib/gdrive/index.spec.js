import {Readable} from 'node:stream';
import {test, stub} from 'supertape';
import {pullout} from 'pullout';
import {tryToCatch} from 'try-to-catch';
import {createMockDrive} from './fixture/mock.js';
import {
    list,
    read,
    readSize,
    readStat,
    remove,
    write,
} from './index.js';

const workPath = new URL('./fixture/work.gdrive', import.meta.url).pathname;
const otherPath = new URL('./fixture/other.gdrive', import.meta.url).pathname;

test('redzip: gdrive: index: write, then read back', async (t) => {
    const {overrides} = createMockDrive();
    
    await write(workPath, '/a.txt', Readable.from('hello'), {}, overrides);
    
    const stream = await read(workPath, '/a.txt', {}, overrides);
    const result = await pullout(stream);
    
    t.equal(result, 'hello');
    t.end();
});

test('redzip: gdrive: index: readStat after write', async (t) => {
    const {overrides} = createMockDrive();
    
    await write(workPath, '/a.txt', Readable.from('hello'), {}, overrides);
    
    const {type, size} = await readStat(workPath, '/a.txt', overrides);
    const result = {
        type,
        size,
    };
    
    const expected = {
        type: 'file',
        size: 5,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: index: readSize raw after write', async (t) => {
    const {overrides} = createMockDrive();
    
    await write(workPath, '/a.txt', Readable.from('hello'), {}, overrides);
    
    const result = await readSize(workPath, '/a.txt', {
        type: 'raw',
    }, overrides);
    
    t.equal(result, 5);
    t.end();
});

test('redzip: gdrive: index: list after write', async (t) => {
    const {overrides} = createMockDrive();
    
    await write(workPath, '/a.txt', Readable.from('hello'), {}, overrides);
    
    const result = await list(workPath, '/', overrides);
    const expected = [`${workPath}/a.txt`];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: index: write, remove, then read gives ENOENT', async (t) => {
    const {overrides} = createMockDrive();
    
    await write(workPath, '/a.txt', Readable.from('hello'), {}, overrides);
    await remove(workPath, '/a.txt', overrides);
    
    const [error] = await tryToCatch(read, workPath, '/a.txt', {}, overrides);
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: gdrive: index: make a folder, then read it', async (t) => {
    const {overrides} = createMockDrive();
    
    await write(workPath, '/Photos/', null, {}, overrides);
    
    const result = await read(workPath, '/Photos', {}, overrides);
    const expected = [];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: index: overwrite, then read back', async (t) => {
    const {overrides} = createMockDrive({
        files: {
            '/a.txt': 'old',
        },
    });
    
    await write(workPath, '/a.txt', Readable.from('new'), {}, overrides);
    
    const stream = await read(workPath, '/a.txt', {}, overrides);
    const result = await pullout(stream);
    
    t.equal(result, 'new');
    t.end();
});

test('redzip: gdrive: index: bad mount file', async (t) => {
    const {overrides} = createMockDrive();
    
    const [error] = await tryToCatch(read, workPath, '/a.txt', {}, {
        ...overrides,
        readFile: stub().resolves('{'),
    });
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: gdrive: index: copy from one account to another', async (t) => {
    const source = createMockDrive({
        files: {
            '/a.txt': 'hello',
        },
    });
    
    const target = createMockDrive();
    
    const stream = await read(workPath, '/a.txt', {}, source.overrides);
    
    await write(otherPath, '/a.txt', stream, {}, target.overrides);
    const result = target
        .findByName('a.txt')
        .data
        .toString();
    
    const expected = 'hello';
    
    t.equal(result, expected);
    t.end();
});
