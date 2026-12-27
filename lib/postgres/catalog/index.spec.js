import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {listRelations, findSource} from './index.js';

const createQuery = (...results) => async () => ({
    rows: results.shift(),
});

const config = {
    schema: 'public',
    names: {},
    dirs: {},
};

const index = (attname, options = {}) => ({
    indexrelid: 1,
    indisprimary: false,
    indisunique: true,
    partial: false,
    expression: false,
    indnkeyatts: 1,
    attnotnull: true,
    atttypid: 25,
    attname,
    ...options,
});

const find = async (name, overrides, kind, indexes = []) => {
    const query = createQuery([{
        name: 'users',
        kind,
    }], indexes);
    
    return await tryToCatch(findSource, query, {
        ...config,
        ...overrides,
    }, name);
};

const names = {
    users: 'email',
};

test('redzip: postgres: catalog: list relations and dirs', async (t) => {
    const query = createQuery([{
        name: 'users',
        kind: 'r',
    }]);
    
    const result = await listRelations(query, {
        ...config,
        dirs: {
            posts: {},
        },
    });
    
    const expected = [
        'users',
        'posts',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: catalog: name collision with dirs', async (t) => {
    const [error] = await find('users', {
        dirs: {
            users: {},
        },
    }, 'r');
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: postgres: catalog: no relation', async (t) => {
    const [error] = await find('constructor', {}, 'r');
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: postgres: catalog: dirs item', async (t) => {
    const [, result] = await find('posts', {
        dirs: {
            posts: {
                name: 'id',
                read: 'SELECT 1; -- end',
            },
        },
    }, 'r');
    
    t.equal(result.from, '(SELECT 1\n) AS q');
    t.end();
});

test('redzip: postgres: catalog: quoted table', async (t) => {
    const [, result] = await find('users', {}, 'r');
    
    t.equal(result.from, '"public"."users"');
    t.end();
});

test('redzip: postgres: catalog: primary key', async (t) => {
    const [, result] = await find('users', {}, 'r', [
        index('id', {
            indisprimary: true,
            atttypid: 23,
        }),
        index('email', {
            indexrelid: 2,
        }),
    ]);
    
    t.deepEqual(result.columns, ['id']);
    t.end();
});

test('redzip: postgres: catalog: composite key', async (t) => {
    const key = {
        indisprimary: true,
        indnkeyatts: 2,
    };
    
    const [, result] = await find('users', {}, 'p', [
        index('a', key),
        index('b', key),
    ]);
    
    t.deepEqual(result.columns, ['a', 'b']);
    t.end();
});

test('redzip: postgres: catalog: no key', async (t) => {
    const [, result] = await find('users', {}, 'r');
    
    t.deepEqual(result.columns, []);
    t.end();
});

test('redzip: postgres: catalog: names column', async (t) => {
    const [, result] = await find('users', {names}, 'r', [
        index('email'),
    ]);
    
    t.deepEqual(result.columns, ['email']);
    t.end();
});

const invalid = {
    'no index': [],
    'nullable': [
        index('email', {
            attnotnull: false,
        }),
    ],
    'partial index': [
        index('email', {
            partial: true,
        }),
    ],
    'expression index': [
        index('email', {
            expression: true,
        }),
    ],
    'multi column index': [
        index('email', {
            indnkeyatts: 2,
        }),
    ],
};

const isInvalidColumn = (indexes) => async (t) => {
    const [error] = await find('users', {names}, 'r', indexes);
    const result = [error.code, error.message.includes('users.email')];
    const expected = ['EINVAL', true];
    
    t.deepEqual(result, expected);
    t.end();
};

test(`redzip: postgres: catalog: invalid names column: no index`, isInvalidColumn(invalid['no index']));

test(`redzip: postgres: catalog: invalid names column: nullable`, isInvalidColumn(invalid.nullable));

test(`redzip: postgres: catalog: invalid names column: partial index`, isInvalidColumn(invalid['partial index']));

test(`redzip: postgres: catalog: invalid names column: expression index`, isInvalidColumn(invalid['expression index']));

test(`redzip: postgres: catalog: invalid names column: multi column index`, isInvalidColumn(invalid['multi column index']));

test('redzip: postgres: catalog: view with names column', async (t) => {
    const [, result] = await find('users', {names}, 'v');
    const expected = [
        ['email'],
        false,
    ];
    
    t.deepEqual([result.columns, result.isTable], expected);
    t.end();
});
