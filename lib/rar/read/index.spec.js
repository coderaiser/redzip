import {Buffer} from 'node:buffer';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockRarFile} from '../fixture/mock.js';
import read from './index.js';

const extractName = ({name}) => name;

test('redzip: rar: read: file', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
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

test('redzip: rar: read: directory', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    const [{name, type}] = await read(outerPath, '/nested');
    
    restoreFs();
    
    const result = {
        name,
        type,
    };
    
    const expected = {
        name: 'words.txt',
        type: 'file',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: rar: read: root: raw', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    const result = await read(outerPath, '/', {
        type: 'raw',
    });
    
    restoreFs();
    
    const expected = [
        'empty-folder',
        'hello.txt',
    ];
    
    t.deepEqual(
        result
            .map(extractName)
            .sort(),
        expected,
    );
    t.end();
});

test('redzip: rar: read: ENOENT', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    const [error] = await tryToCatch(read, outerPath, '/missing.txt');
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});
