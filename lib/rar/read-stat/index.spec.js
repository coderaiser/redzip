import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockRarFile} from '../fixture/mock.js';
import readStat from './index.js';

test('redzip: rar: readStat: file', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    const {
        type,
        name,
        size,
        mode,
        owner,
    } = await readStat(outerPath, '/hello.txt');
    
    restoreFs();
    
    const result = {
        type,
        name,
        size,
        mode,
        owner,
    };
    
    const expected = {
        type: 'file',
        name: 'hello.txt',
        size: 11,
        mode: 0o644,
        owner: 0,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: rar: readStat: directory', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    const {type, mode} = await readStat(outerPath, '/empty-folder');
    
    restoreFs();
    
    const result = [type, mode];
    const expected = ['dir', 0o755];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: rar: readStat: root', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    const {type, name} = await readStat(outerPath, '');
    
    restoreFs();
    
    const result = [type, name];
    const expected = [
        'dir',
        '/',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: rar: readStat: ENOENT', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    const [error] = await tryToCatch(readStat, outerPath, '/missing.txt');
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});
