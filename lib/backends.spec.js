import {test} from 'supertape';
import {backends, localBackend} from './backends.js';
import * as zip from './zip/index.js';
import * as local from './local/index.js';
import * as fat from './fat/index.js';

test('redzip: backends: zip', (t) => {
    const [zipBackend] = backends;
    const result = zipBackend;
    
    const expected = {
        name: 'zip',
        extension: '.zip',
        module: zip,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: backends: fat', (t) => {
    const [, fatBackend] = backends;
    const result = fatBackend;
    
    const expected = {
        name: 'fat',
        extension: '.fat',
        module: fat,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: backends: local', (t) => {
    t.equal(localBackend, local);
    t.end();
});
