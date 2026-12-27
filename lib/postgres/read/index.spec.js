import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {pullout} from 'pullout';
import {
    begin,
    relations,
    primaryKey,
    noKey,
    count,
    rows,
    row,
    setup,
} from '../fixture/results.js';
import {read} from './index.js';

const getName = ({name}) => name;

const file = [
    begin,
    relations,
    primaryKey,
    rows(row(1)),
];

const getNames = (files) => files.map(getName);

const readPath = async (innerPath, results, options) => {
    const {overrides} = setup(results);
    return await read('/work.postgres', innerPath, options, overrides);
};

test('redzip: postgres: read: file: content', async (t) => {
    const stream = await readPath('/users/1.json', file);
    const result = await pullout(stream);
    const expected = '{\n    "id": 1,\n    "title": "hello",\n    "data": null\n}';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: read: file: contentLength', async (t) => {
    const {type, contentLength} = await readPath('/users/1.json', file);
    const result = [type, contentLength];
    const expected = ['file', 55];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: read: root: sort order', async (t) => {
    const files = await readPath('/', [begin, relations], {
        type: 'raw',
        order: 'desc',
    });
    
    const result = getNames(files);
    
    const expected = [
        'users',
        'user-posts',
        'logs',
        'emails',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: read: directory: raw', async (t) => {
    const [first] = await readPath('/users', [
        begin,
        relations,
        primaryKey,
        count(1),
        rows(row(1)),
    ], {
        type: 'raw',
    });
    
    const expected = {
        name: '1.json',
        size: 55,
        date: 0,
        type: 'file',
        owner: 0,
        mode: 0o644,
    };
    
    t.deepEqual(first, expected);
    t.end();
});

test('redzip: postgres: read: directory: formatted', async (t) => {
    const [first] = await readPath('/users', [
        begin,
        relations,
        primaryKey,
        count(1),
        rows(row(1)),
    ]);
    
    t.equal(first.mode, 'rw- r-- r--');
    t.end();
});

test('redzip: postgres: read: directory: offset present', async (t) => {
    const results = [
        begin,
        relations,
        primaryKey,
        count(3),
        rows(row(1), row(2)),
    ];
    
    const files = await readPath('/users', results);
    const result = getNames(files);
    
    const expected = [
        'offset',
        '1.json',
        '2.json',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: read: directory: offset absent', async (t) => {
    const results = [
        begin,
        relations,
        primaryKey,
        count(2),
        rows(row(1), row(2)),
    ];
    
    const files = await readPath('/users', results);
    const result = getNames(files);
    
    const expected = [
        '1.json',
        '2.json',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: read: directory: no name column', async (t) => {
    const result = await readPath('/logs', [begin, relations, noKey]);
    const expected = [];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: read: offset', async (t) => {
    const files = await readPath('/users/offset', [
        begin,
        relations,
        primaryKey,
        count(3),
    ]);
    
    const result = getNames(files);
    const expected = ['2'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: read: page', async (t) => {
    const results = [
        begin,
        relations,
        primaryKey,
        count(3),
        rows(row(3)),
    ];
    
    const files = await readPath('/users/offset/2', results);
    const result = getNames(files);
    const expected = ['3.json'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: read: read only transaction', async (t) => {
    const {overrides, queries} = setup([begin, relations]);
    
    await read('/work.postgres', '/', undefined, overrides);
    
    t.equal(queries[0].text, 'BEGIN TRANSACTION READ ONLY');
    t.end();
});

test('redzip: postgres: read: invalid path: no connection', async (t) => {
    const {overrides, calls} = setup();
    
    await tryToCatch(read, '/work.postgres', '/a/b', {}, overrides);
    const result = calls;
    const expected = [];
    
    t.deepEqual(result, expected);
    t.end();
});
