import {join, dirname} from 'node:path';
import {stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {test} from 'supertape';
import readStat from './index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

test('redzip: local: readStat: file', async (t) => {
    const outerPath = join(__dirname, '..', 'fixture', 'list', 'list-file2.js');
    const innerPath = '';
    
    const names = await readStat(outerPath, innerPath);
    const {mode} = await stat(outerPath);
    
    delete names.date;
    delete names.owner;
    
    const expected = {
        mode,
        name: 'list-file2.js',
        size: 0,
        type: 'file',
    };
    
    t.deepEqual(names, expected);
    t.end();
});

test('redzip: local: readStat: directory', async (t) => {
    const outerPath = join(__dirname, '..', 'fixture', 'list');
    const innerPath = '';
    
    const names = await readStat(outerPath, innerPath);
    const {mode} = await stat(outerPath);
    
    delete names.date;
    delete names.owner;
    
    const expected = {
        name: 'list',
        mode,
        size: 0,
        type: 'dir',
    };
    
    t.deepEqual(names, expected);
    t.end();
});
