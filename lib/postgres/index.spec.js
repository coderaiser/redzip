import {Readable} from 'node:stream';
import {test} from 'supertape';
import * as postgres from './index.js';
import {
    begin,
    relations,
    primaryKey,
    count,
    rows,
    row,
    affected,
    setup,
} from './fixture/results.js';

const outer = '/work.postgres';
const inner = '/users/1.json';

const find = [
    begin,
    relations,
    primaryKey,
    rows(row(1)),
];

test('redzip: postgres: index: list', async (t) => {
    const {overrides} = setup([begin, relations]);
    const result = await postgres.list(outer, '/', overrides);
    
    t.equal(result.length, 4);
    t.end();
});

test('redzip: postgres: index: read', async (t) => {
    const {overrides} = setup(find);
    const {type} = await postgres.read(outer, inner, {}, overrides);
    
    t.equal(type, 'file');
    t.end();
});

test('redzip: postgres: index: readSize', async (t) => {
    const {overrides} = setup([
        begin,
        relations,
        primaryKey,
        count(0),
        rows(),
    ]);
    
    const result = await postgres.readSize(outer, '/users', {type: 'raw'}, overrides);
    
    t.equal(result, 0);
    t.end();
});

test('redzip: postgres: index: readStat', async (t) => {
    const {overrides} = setup(find);
    const {type} = await postgres.readStat(outer, inner, overrides);
    
    t.equal(type, 'file');
    t.end();
});

test('redzip: postgres: index: write', async (t) => {
    const {overrides, queries} = setup([...find, affected()]);
    const stream = Readable.from(['{"title": "a"}']);
    
    await postgres.write(outer, inner, stream, undefined, overrides);
    
    t.equal(queries.at(-1).text, 'COMMIT');
    t.end();
});

test('redzip: postgres: index: remove', async (t) => {
    const {overrides, queries} = setup([
        begin,
        relations,
        primaryKey,
        affected(),
    ]);
    
    await postgres.remove(outer, inner, overrides);
    
    t.equal(queries.at(-1).text, 'COMMIT');
    t.end();
});
