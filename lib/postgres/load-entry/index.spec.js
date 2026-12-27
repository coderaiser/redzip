import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {createMockClient} from '../fixture/mock.js';
import {
    config,
    relations,
    primaryKey,
    count,
    rows,
    row,
} from '../fixture/results.js';
import {loadEntry} from './index.js';

const load = async (innerPath, results) => {
    const {Client} = createMockClient(results);
    const client = new Client();
    
    const query = async (text, values) => await client.query({
        text,
        values,
    });
    
    return await tryToCatch(loadEntry, query, {
        schema: 'public',
        names: {},
        ...config,
    }, innerPath, 'stat');
};

const toNames = (children) => {
    const names = [];
    
    for (const {name} of children) {
        names.push(name);
    }
    
    return names;
};

test('redzip: postgres: load-entry: root', async (t) => {
    const [, entry] = await load('/', [relations]);
    const result = toNames(entry.children);
    
    const expected = [
        'users',
        'logs',
        'emails',
        'user-posts',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: load-entry: offset: not needed', async (t) => {
    const [error] = await load('/users/offset', [relations, primaryKey, count(2)]);
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: postgres: load-entry: offset: pages', async (t) => {
    const [, entry] = await load('/users/offset', [relations, primaryKey, count(5)]);
    const result = toNames(entry.children);
    const expected = ['2', '4'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: load-entry: page after the end', async (t) => {
    const [error] = await load('/users/offset/2', [relations, primaryKey, count(2)]);
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: postgres: load-entry: file: absent', async (t) => {
    const [error] = await load('/users/9.json', [relations, primaryKey, rows()]);
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: postgres: load-entry: file: bad name', async (t) => {
    const [error] = await load('/users/1,2.json', [relations, primaryKey]);
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: postgres: load-entry: file: no name column', async (t) => {
    const [error] = await load('/logs/1.json', [
        relations, {
            rows: [],
        },
    ]);
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: postgres: load-entry: file', async (t) => {
    const [, entry] = await load('/users/offset/2/1.json', [relations, primaryKey, rows(row(1))]);
    
    t.equal(entry.name, '1.json');
    t.end();
});
