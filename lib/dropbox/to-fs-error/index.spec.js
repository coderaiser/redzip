import {test} from 'supertape';
import {createEnoent, toFsError} from './index.js';

test('redzip: dropbox: to-fs-error: createEnoent', (t) => {
    const {
        code,
        path,
        message,
    } = createEnoent('stat', '/a.txt');
    
    const expected = {
        code: 'ENOENT',
        path: '/a.txt',
        message: `ENOENT: no such file or directory, stat '/a.txt'`,
    };
    
    const result = {
        code,
        path,
        message,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox: to-fs-error: not_found becomes ENOENT', (t) => {
    const {code, path} = toFsError(Error('path/not_found/..'), {
        syscall: 'stat',
        path: '/a.txt',
    });
    
    const expected = {
        code: 'ENOENT',
        path: '/a.txt',
    };
    
    const result = {
        code,
        path,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox: to-fs-error: other error is unchanged', (t) => {
    const original = Error('invalid_access_token/..');
    const error = toFsError(original, {
        syscall: 'stat',
        path: '/a.txt',
    });
    
    t.equal(error, original);
    t.end();
});
