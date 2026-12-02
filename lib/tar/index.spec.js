import {Readable} from 'node:stream';
import {relative} from 'node:path';
import {test} from 'supertape';
import {
    mockTarFile,
    mockTarGzFile,
    mockTarBzip2File,
} from './fixture/mock.js';
import {
    tar,
    tarGz,
    tarBzip2,
} from './index.js';

test('redzip: tar: readStat', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const {type, size} = await tar.readStat(outerPath, '/hello.txt');
    
    restoreFs();
    
    const result = [type, size];
    const expected = ['file', 11];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: tarGz: readStat', async (t) => {
    const {outerPath, restoreFs} = await mockTarGzFile();
    const {type, size} = await tarGz.readStat(outerPath, '/hello.txt');
    
    restoreFs();
    
    const result = [type, size];
    const expected = ['file', 11];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: distinct modules', (t) => {
    t.notEqual(tar, tarGz);
    t.end();
});

test('redzip: tar: all operations', async (t) => {
    const {outerPath, restoreFs} = await mockTarGzFile();
    
    await tarGz.write(outerPath, '/a.txt', null);
    await tarGz.remove(outerPath, '/a.txt');
    
    const paths = await tarGz.list(outerPath, '/');
    const size = await tarGz.readSize(outerPath, '/', {
        type: 'raw',
    });
    
    const names = await tarGz.read(outerPath, '/', {
        type: 'raw',
    });
    
    restoreFs();
    
    const result = [paths.length, size, names.length];
    const expected = [4, 25, 3];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: tarBzip2: readStat', async (t) => {
    const {outerPath, restoreFs} = await mockTarBzip2File();
    const {type, size} = await tarBzip2.readStat(outerPath, '/hello.txt');
    
    restoreFs();
    
    const result = [type, size];
    const expected = ['file', 11];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: tarBzip2: list', async (t) => {
    const {outerPath, restoreFs} = await mockTarBzip2File();
    const files = await tarBzip2.list(outerPath, '/');
    
    restoreFs();
    
    t.equal(files.length, 4);
    t.end();
});

test('redzip: tar: tarBzip2: read', async (t) => {
    const {outerPath, restoreFs} = await mockTarBzip2File();
    const content = await tarBzip2.read(outerPath, '/hello.txt');
    
    restoreFs();
    const result = content.toString();
    const expected = 'hello world';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: tar: tarBzip2: readSize', async (t) => {
    const {outerPath, restoreFs} = await mockTarBzip2File();
    const size = await tarBzip2.readSize(outerPath, '/hello.txt', {
        type: 'raw',
    });
    
    restoreFs();
    
    t.equal(size, 11);
    t.end();
});

test('redzip: tar: tarBzip2: write, remove', async (t) => {
    const {outerPath, restoreFs} = await mockTarBzip2File();
    
    await tarBzip2.write(outerPath, '/new.txt', Readable.from('hi'));
    await tarBzip2.remove(outerPath, '/hello.txt');
    const names = [];
    
    for (const path of await tarBzip2.list(outerPath, '/')) {
        names.push(relative(outerPath, path));
    }
    
    restoreFs();
    const result = names.sort();
    
    const expected = [
        'dir',
        'dir/nested.txt',
        'empty.txt',
        'new.txt',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: three distinct backends', (t) => {
    t.ok(tar !== tarBzip2 && tarBzip2 !== tarGz && tar !== tarGz);
    t.end();
});
