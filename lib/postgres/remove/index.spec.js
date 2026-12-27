import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {
    begin,
    relations,
    primaryKey,
    noKey,
    posts,
    post,
    affected,
    setup,
} from '../fixture/results.js';
import {remove} from './index.js';

const run = async (innerPath, results, config) => {
    const mock = setup(results, config);
    const [error] = await tryToCatch(remove, '/work.postgres', innerPath, mock.overrides);
    
    return {
        ...mock,
        error,
    };
};

const code = async (...args) => {
    const {error} = await run(...args);
    return error.code;
};

test('redzip: postgres: remove: row', async (t) => {
    const {queries} = await run('/users/1.json', [
        begin,
        relations,
        primaryKey,
        affected(),
    ]);
    
    const expected = {
        text: 'DELETE FROM "public"."users" WHERE "id" = $1',
        values: ['1'],
    };
    
    t.deepEqual(queries[3], expected);
    t.end();
});

test('redzip: postgres: remove: no row', async (t) => {
    const result = await code('/users/1.json', [
        begin,
        relations,
        primaryKey,
        affected(0),
    ]);
    
    const expected = 'ENOENT';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: remove: more than one row', async (t) => {
    const result = await code('/users/1.json', [
        begin,
        relations,
        primaryKey,
        affected(2),
    ]);
    
    const expected = 'EINVAL';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: remove: no name column', async (t) => {
    const result = await code('/logs/1.json', [begin, relations, noKey]);
    const expected = 'ENOENT';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: remove: directory', async (t) => {
    const result = await code('/users', []);
    const expected = 'EPERM';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: remove: dirs', async (t) => {
    const {queries} = await run('/user-posts/7.json', [
        begin,
        relations,
        posts(post),
        affected(),
    ]);
    
    const expected = {
        text: 'DELETE FROM posts WHERE id = $1',
        values: ['7'],
    };
    
    t.deepEqual(queries[3], expected);
    t.end();
});

test('redzip: postgres: remove: dirs: no row', async (t) => {
    const result = await code('/user-posts/7.json', [begin, relations, posts()]);
    const expected = 'ENOENT';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: remove: dirs: no remove', async (t) => {
    const config = {
        dirs: {
            'user-posts': {
                name: 'post_id',
                read: 'SELECT 1',
            },
        },
    };
    
    const result = await code('/user-posts/7.json', [begin, relations], config);
    const expected = 'EROFS';
    
    t.equal(result, expected);
    t.end();
});

const isReadonly = (path) => async (t) => {
    const {error, calls} = await run(path, [], {
        readonly: true,
    });
    
    const result = [error.code, calls];
    
    const expected = [
        'EROFS',
        [],
    ];
    
    t.deepEqual(result, expected);
    t.end();
};

test(`redzip: postgres: remove: readonly: /users/1.json`, isReadonly('/users/1.json'));

test(`redzip: postgres: remove: readonly: /user-posts/7.json`, isReadonly('/user-posts/7.json'));

test(`redzip: postgres: remove: readonly: /emails/1.json`, isReadonly('/emails/1.json'));

test(`redzip: postgres: remove: readonly: /users`, isReadonly('/users'));
