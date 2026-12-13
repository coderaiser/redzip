import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockRarFile} from '../fixture/mock.js';
import {list} from '../list/index.js';
import readStat from '../read-stat/index.js';
import remove from './index.js';

const transformPath = (outerPath) => (path) => path.replace(outerPath, '');

test('redzip: rar: remove: file', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    
    await remove(outerPath, '/hello.txt');
    const [error] = await tryToCatch(readStat, outerPath, '/hello.txt');
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: rar: remove: ENOENT', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    const [error] = await tryToCatch(remove, outerPath, '/missing.txt');
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: rar: remove: directory with content', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    
    await remove(outerPath, '/nested');
    const result = await list(outerPath, '');
    
    restoreFs();
    
    const expected = [
        '/hello.txt',
        '/empty-folder',
    ];
    
    t.deepEqual(result.map(transformPath(outerPath)), expected);
    t.end();
});
