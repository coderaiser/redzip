import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockTarFile, mockTarGzFile} from '../fixture/mock.js';
import readStat from './index.js';

test('redzip: tar: read-stat: file', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const {
        type,
        name,
        size,
    } = await readStat(outerPath,
        '/hello.txt');
    
    restoreFs();
    
    const result = [type, name, size];
    const expected = ['file', 'hello.txt', 11];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: read-stat: directory', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const {type} = await readStat(outerPath, '/dir');
    
    restoreFs();
    
    t.equal(type, 'dir');
    t.end();
});

test('redzip: tar: read-stat: root', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const {type, name} = await readStat(outerPath, '/');
    
    restoreFs();
    
    const result = [type, name];
    const expected = [
        'dir',
        '/',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: read-stat: no mode', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const {mode} = await readStat(outerPath, '/hello.txt');
    
    restoreFs();
    
    t.ok(mode);
    t.end();
});

test('redzip: tar: read-stat: missing', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const [error] = await tryToCatch(readStat, outerPath, '/missing.txt');
    
    restoreFs();
    
    t.match(error.message, 'ENOENT: no such file or directory');
    t.end();
});

test('redzip: tar: read-stat: gzip: file', async (t) => {
    const {outerPath, restoreFs} = await mockTarGzFile();
    const {type, size} = await readStat(outerPath, '/hello.txt', {}, {
        gzip: true,
    });
    
    restoreFs();
    
    const result = [type, size];
    const expected = ['file', 11];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: read-stat: gzip: missing', async (t) => {
    const {outerPath, restoreFs} = await mockTarGzFile();
    const [error] = await tryToCatch(readStat, outerPath, '/missing.txt', {}, {
        gzip: true,
    });
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});
