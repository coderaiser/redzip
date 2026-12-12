import {Buffer} from 'node:buffer';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockTarFile, mockTarGzFile} from '../fixture/mock.js';
import read from './index.js';

const isNameEqualToHelloTxt = ({name}) => name === 'hello.txt';

test('redzip: tar: read: file', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const result = await read(outerPath, '/hello.txt');
    
    restoreFs();
    
    const expected = ['file', 11, 'hello world'];
    
    t.deepEqual([
        result.type,
        result.contentLength,
        Buffer
            .from(result)
            .toString(),
    ], expected);
    t.end();
});

test('redzip: tar: read: directory', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const [{name, type}] = await read(outerPath, '/dir');
    
    restoreFs();
    
    const result = [name, type];
    const expected = [
        'nested.txt',
        'file',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: read: root: raw', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const result = await read(outerPath, '/', {
        type: 'raw',
        sort: 'name',
        order: 'desc',
    });
    
    restoreFs();
    
    t.equal(result.find(isNameEqualToHelloTxt).size, 11);
    t.end();
});

test('redzip: tar: read: missing', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const [error] = await tryToCatch(read, outerPath, '/missing.txt');
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: tar: read: gzip', async (t) => {
    const {outerPath, restoreFs} = await mockTarGzFile();
    const result = await read(outerPath, '/hello.txt', {}, {
        gzip: true,
    });
    
    restoreFs();
    
    t.equal(
        Buffer
            .from(result)
            .toString(),
        'hello world',
    );
    t.end();
});
