import {test} from 'supertape';
import {mockTarFile} from '../fixture/mock.js';
import {list} from './index.js';

const toBase = (path) => path
    .split('/')
    .at(-1);

test('redzip: tar: list: root', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const paths = await list(outerPath, '/');
    
    restoreFs();
    
    t.equal(paths.length, 4);
    t.end();
});

test('redzip: tar: list: directory', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const paths = await list(outerPath, '/dir');
    
    restoreFs();
    const result = paths.map(toBase);
    const expected = ['nested.txt'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: list: file', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const paths = await list(outerPath, '/hello.txt');
    
    restoreFs();
    const result = paths.map(toBase);
    const expected = ['hello.txt'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: list: gzip', async (t) => {
    const {mockTarGzFile} = await import('../fixture/mock.js');
    const {outerPath, restoreFs} = await mockTarGzFile();
    
    const paths = await list(outerPath, '/', {
        gzip: true,
    });
    
    restoreFs();
    
    t.equal(paths.length, 4);
    t.end();
});
