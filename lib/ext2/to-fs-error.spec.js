import {test} from 'supertape';
import {toFsError} from './to-fs-error.js';

test('redzip: ext2: to-fs-error: adds a missing path', (t) => {
    const error = toFsError({
        code: 'ENOENT',
    }, '/a');
    
    t.equal(error.path, '/a');
    t.end();
});

test('redzip: ext2: to-fs-error: keeps an existing path', (t) => {
    const error = toFsError({
        code: 'ENOENT',
        path: '/already-set',
    }, '/a');
    
    t.equal(error.path, '/already-set');
    t.end();
});
