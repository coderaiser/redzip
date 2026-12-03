import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'supertape';
import {list} from './index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const {isArray} = Array;

test('redzip: local: list', async (t) => {
    const outerPath = join(__dirname, '..', 'fixture', 'list');
    const innerPath = '';
    
    const names = await list(outerPath, innerPath);
    const result = isArray(names);
    
    t.ok(result);
    t.end();
});

test('redzip: local: list: nested directory', async (t) => {
    const outerPath = join(__dirname, '..', 'fixture', 'list');
    const innerPath = '';
    
    const names = await list(outerPath, innerPath);
    const expected = join(outerPath, 'nested');
    
    t.match(names, expected);
    t.end();
});

test('redzip: local: list: file inside nested directory', async (t) => {
    const outerPath = join(__dirname, '..', 'fixture', 'list');
    const innerPath = '';
    
    const names = await list(outerPath, innerPath);
    const expected = join(outerPath, 'nested', 'list-file3.js');
    
    t.match(names, expected);
    t.end();
});

test('redzip: local: list: file', async (t) => {
    const outerPath = join(__dirname, '..', 'fixture', 'list', 'list-file2.js');
    const innerPath = '';
    
    const names = await list(outerPath, innerPath);
    
    const expected = [outerPath];
    
    t.deepEqual(names, expected);
    t.end();
});
