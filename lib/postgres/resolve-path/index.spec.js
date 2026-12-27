import {test} from 'supertape';
import {tryCatch} from 'try-catch';
import {resolvePath} from './index.js';

const valid = {
    '/': {
        type: 'root',
    },
    '/users': {
        type: 'directory',
        dir: 'users',
    },
    '/users/': {
        type: 'directory',
        dir: 'users',
    },
    '/users/offset': {
        type: 'offset',
        dir: 'users',
    },
    '/users/offset/4': {
        type: 'page',
        dir: 'users',
        offset: 4,
    },
    '/users/a.json': {
        type: 'file',
        dir: 'users',
        file: 'a.json',
    },
    '/users/offset/2/a.json': {
        type: 'file',
        dir: 'users',
        file: 'a.json',
    },
};

const isResolved = (path) => (t) => {
    const result = resolvePath(path, 2, 'stat');
    const expected = valid[path];
    
    t.deepEqual(result, expected);
    t.end();
};

test(`redzip: postgres: resolve-path: /`, isResolved('/'));

test(`redzip: postgres: resolve-path: /users`, isResolved('/users'));

test(`redzip: postgres: resolve-path: /users/`, isResolved('/users/'));

test(`redzip: postgres: resolve-path: /users/offset`, isResolved('/users/offset'));

test(`redzip: postgres: resolve-path: /users/offset/4`, isResolved('/users/offset/4'));

test(`redzip: postgres: resolve-path: /users/a.json`, isResolved('/users/a.json'));

test(`redzip: postgres: resolve-path: /users/offset/2/a.json`, isResolved('/users/offset/2/a.json'));

const isNotResolved = (path) => (t) => {
    const [error] = tryCatch(resolvePath, path, 2, 'stat');
    
    t.equal(error.code, 'ENOENT');
    t.end();
};

test(`redzip: postgres: resolve-path: invalid: /users/a`, isNotResolved('/users/a'));

test(`redzip: postgres: resolve-path: invalid: /users/offset/0`, isNotResolved('/users/offset/0'));

test(`redzip: postgres: resolve-path: invalid: /users/offset/3`, isNotResolved('/users/offset/3'));

test(`redzip: postgres: resolve-path: invalid: /users/offset/x`, isNotResolved('/users/offset/x'));

test(`redzip: postgres: resolve-path: invalid: /users/offset/2/a`, isNotResolved('/users/offset/2/a'));

test(`redzip: postgres: resolve-path: invalid: /users/offset/2/a.json/b`, isNotResolved('/users/offset/2/a.json/b'));

test(`redzip: postgres: resolve-path: invalid: /users/x/a.json`, isNotResolved('/users/x/a.json'));
