import {test} from 'supertape';
import {mockRarFile} from '../fixture/mock.js';
import {list} from './index.js';

const toRelative = (outerPath) => (path) => path.replace(outerPath, '');

test('redzip: rar: list: root', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    const result = await list(outerPath, '');
    
    restoreFs();
    
    const expected = [
        '/hello.txt',
        '/empty-folder',
        '/nested/words.txt',
    ];
    
    t.deepEqual(result.map(toRelative(outerPath)), expected);
    t.end();
});

test('redzip: rar: list: directory', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    const result = await list(outerPath, '/nested');
    
    restoreFs();
    
    const expected = ['/nested/words.txt'];
    
    t.deepEqual(result.map(toRelative(outerPath)), expected);
    t.end();
});
