import {Buffer} from 'node:buffer';
import {Readable} from 'node:stream';
import {gzipSync} from 'node:zlib';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {
    begin,
    relations,
    primaryKey,
    noKey,
    rows,
    posts,
    post,
    row,
    affected,
    setup,
} from '../fixture/results.js';
import {write} from './index.js';

const isUpdateInsertDeleteMethod = ({text}) => /^(UPDATE|INSERT|DELETE)/.test(text);
const isString = (a) => typeof a === 'string';

const {stringify} = JSON;
const toStream = (data) => Readable.from([
    Buffer.from(data),
]);

const existing = [
    begin,
    relations,
    primaryKey,
    rows(row(1)),
    affected(),
];

const absent = [
    begin,
    relations,
    primaryKey,
    rows(),
    affected(),
];

const dirExisting = [
    begin,
    relations,
    posts(post),
    affected(),
];

const dirAbsent = [
    begin,
    relations,
    posts(),
    affected(),
];

const run = async (innerPath, data, results, config, options) => {
    const mock = setup(results, config);
    const stream = isString(data) ? toStream(data) : toStream(stringify(data));
    const [error] = await tryToCatch(write, '/work.postgres', innerPath, stream, options, mock.overrides);
    
    return {
        ...mock,
        error,
        // BEGIN, catalog and find come first, COMMIT or ROLLBACK is the last
        change: mock.queries.find(isUpdateInsertDeleteMethod),
    };
};

const code = async (...args) => {
    const {error} = await run(...args);
    return error.code;
};

test('redzip: postgres: write: update changed columns only', async (t) => {
    const {change} = await run('/users/1.json', {
        id: 1,
        title: 'new',
        data: null,
    }, existing);
    
    const expected = {
        text: 'UPDATE "public"."users" SET "title" = $1 WHERE "id" = $2',
        values: ['new', '1'],
    };
    
    t.deepEqual(change, expected);
    t.end();
});

test('redzip: postgres: write: lock table row', async (t) => {
    const {queries} = await run('/users/1.json', {}, existing);
    const result = queries[3].text.endsWith('FOR UPDATE');
    
    t.ok(result);
    t.end();
});

test('redzip: postgres: write: view: no lock', async (t) => {
    const {queries} = await run('/emails/1.json', {}, [begin, relations, rows(row(1))], {
        names: {
            emails: 'id',
        },
    });
    
    const result = queries[2].text.endsWith('FOR UPDATE');
    
    t.notOk(result);
    t.end();
});

test('redzip: postgres: write: json', async (t) => {
    const {change} = await run('/users/1.json', {
        data: [1],
    }, existing);
    
    t.deepEqual(change.values, ['[1]', '1']);
    t.end();
});

test('redzip: postgres: write: null', async (t) => {
    const {change} = await run('/users/1.json', {
        title: null,
    }, existing);
    
    t.deepEqual(change.values, [null, '1']);
    t.end();
});

test('redzip: postgres: write: rename by name column', async (t) => {
    const {change} = await run('/users/1.json', {
        id: 2,
    }, existing);
    
    t.deepEqual(change.values, [2, '1']);
    t.end();
});

test('redzip: postgres: write: no change', async (t) => {
    const {change} = await run('/users/1.json', row(1), existing);
    
    t.notOk(change);
    t.end();
});

test('redzip: postgres: write: unzip', async (t) => {
    const mock = setup(existing);
    const stream = Readable.from([
        gzipSync('{"title": "zip"}'),
    ]);
    
    await write('/work.postgres', '/users/1.json', stream, {
        unzip: true,
    }, mock.overrides);
    
    t.deepEqual(mock.queries[4].values, ['zip', '1']);
    t.end();
});

test('redzip: postgres: write: invalid JSON', async (t) => {
    const result = await code('/users/1.json', '{', []);
    const expected = 'EINVAL';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: write: not an object', async (t) => {
    const result = await code('/users/1.json', [], []);
    const expected = 'EINVAL';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: write: insert', async (t) => {
    const {change} = await run('/users/5.json', {
        title: 'a',
        data: 'b',
    }, absent);
    
    const expected = {
        text: 'INSERT INTO "public"."users" ("title", "data", "id") VALUES ($1, $2, $3)',
        values: ['a', '"b"', '5'],
    };
    
    t.deepEqual(change, expected);
    t.end();
});

test('redzip: postgres: write: insert: name column agrees', async (t) => {
    const {change} = await run('/users/5.json', {
        id: 5,
    }, absent);
    
    t.deepEqual(change.values, ['5']);
    t.end();
});

test('redzip: postgres: write: insert: rename by copy', async (t) => {
    const result = await code('/users/5.json', {id: 1}, absent);
    const expected = 'EINVAL';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: write: bad file name', async (t) => {
    const result = await code('/users/1,2.json', {}, [begin, relations, primaryKey]);
    const expected = 'EINVAL';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: write: no name column', async (t) => {
    const result = await code('/logs/1.json', {}, [begin, relations, noKey]);
    const expected = 'EINVAL';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: write: mkdir', async (t) => {
    const {overrides} = setup();
    const [error] = await tryToCatch(write, '/work.postgres', '/users', undefined, undefined, overrides);
    
    t.equal(error.code, 'EPERM');
    t.end();
});

test('redzip: postgres: write: directory', async (t) => {
    const result = await code('/users', {}, []);
    const expected = 'EPERM';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: write: more than one row', async (t) => {
    const results = [
        begin,
        relations,
        primaryKey,
        rows(row(1)),
        affected(2),
    ];
    
    const {queries} = await run('/users/1.json', {title: 'x'}, results);
    
    t.equal(queries.at(-1).text, 'ROLLBACK');
    t.end();
});

test('redzip: postgres: write: more than one row: insert', async (t) => {
    const results = [
        begin,
        relations,
        primaryKey,
        rows(),
        affected(2),
    ];
    
    const result = await code('/users/1.json', {}, results);
    const expected = 'EINVAL';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: write: update affects no rows', async (t) => {
    const results = [
        begin,
        relations,
        primaryKey,
        rows(row(1)),
        affected(0),
    ];
    
    const result = await code('/users/1.json', {title: 'x'}, results);
    const expected = 'ENOENT';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: write: postgres error', async (t) => {
    const boom = Error('boom');
    const results = [
        begin,
        relations,
        primaryKey,
        rows(row(1)),
        boom,
    ];
    
    const {error} = await run('/users/1.json', {title: 'x'}, results);
    
    t.equal(error, boom);
    t.end();
});

test('redzip: postgres: write: dirs: write', async (t) => {
    const {change} = await run('/user-posts/7.json', {
        title: 'new',
    }, dirExisting);
    
    const expected = {
        text: 'UPDATE posts SET title = $1 WHERE id = $2',
        values: ['new', '7'],
    };
    
    t.deepEqual(change, expected);
    t.end();
});

test('redzip: postgres: write: dirs: create', async (t) => {
    const {change} = await run('/user-posts/8.json', {
        title: 'new',
    }, dirAbsent);
    
    t.deepEqual(change.values, ['8', 'new']);
    t.end();
});

test('redzip: postgres: write: dirs: no change', async (t) => {
    const {change} = await run('/user-posts/7.json', post, dirExisting);
    
    t.notOk(change);
    t.end();
});

test('redzip: postgres: write: dirs: changed column is not a parameter', async (t) => {
    const result = await code('/user-posts/7.json', {email: 'x'}, dirExisting);
    const expected = 'EINVAL';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: write: dirs: name column disagrees', async (t) => {
    const result = await code('/user-posts/7.json', {post_id: 8}, dirExisting);
    const expected = 'EINVAL';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: write: dirs: unknown parameter', async (t) => {
    const result = await code('/user-posts/8.json', {}, dirAbsent);
    const expected = 'EINVAL';
    
    t.equal(result, expected);
    t.end();
});

const onlyRead = {
    dirs: {
        'user-posts': {
            name: 'post_id',
            read: 'SELECT 1',
        },
    },
};

test('redzip: postgres: write: dirs: no write', async (t) => {
    const result = await code('/user-posts/7.json', {title: 'x'}, dirExisting, onlyRead);
    const expected = 'EROFS';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: write: dirs: no create', async (t) => {
    const result = await code('/user-posts/8.json', {}, dirAbsent, onlyRead);
    const expected = 'EROFS';
    
    t.equal(result, expected);
    t.end();
});

const isReadonly = (path) => async (t) => {
    const {error, calls} = await run(path, {}, [], {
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

test(`redzip: postgres: write: readonly: /users/1.json`, isReadonly('/users/1.json'));

test(`redzip: postgres: write: readonly: /user-posts/7.json`, isReadonly('/user-posts/7.json'));

test(`redzip: postgres: write: readonly: /emails/1.json`, isReadonly('/emails/1.json'));

test(`redzip: postgres: write: readonly: /`, isReadonly('/'));

test(`redzip: postgres: write: readonly: /a/b`, isReadonly('/a/b'));

test('redzip: postgres: write: readonly: mkdir', async (t) => {
    const {overrides} = setup([], {
        readonly: true,
    });
    
    const [error] = await tryToCatch(write, '/work.postgres', '/users', null, {}, overrides);
    
    t.equal(error.code, 'EROFS');
    t.end();
});
