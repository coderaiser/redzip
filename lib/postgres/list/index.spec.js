import {test} from 'supertape';
import {
    begin,
    relations,
    primaryKey,
    count,
    rows,
    posts,
    post,
    row,
    setup,
} from '../fixture/results.js';
import {list} from './index.js';

const listPath = async (innerPath, results) => {
    const {overrides} = setup(results);
    return await list('/work.postgres', innerPath, overrides);
};

test('redzip: postgres: list: root', async (t) => {
    const result = await listPath('/', [begin, relations]);
    const expected = [
        '/work.postgres/users',
        '/work.postgres/logs',
        '/work.postgres/emails',
        '/work.postgres/user-posts',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: list: table', async (t) => {
    const result = await listPath('/users', [
        begin,
        relations,
        primaryKey,
        count(3),
        rows(row(1)),
    ]);
    
    const expected = [
        '/work.postgres/users/1.json',
        '/work.postgres/users/offset',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: list: dirs item', async (t) => {
    const result = await listPath('/user-posts', [
        begin,
        relations,
        count(1),
        posts(post),
    ]);
    
    const expected = ['/work.postgres/user-posts/7.json'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: list: offset', async (t) => {
    const result = await listPath('/users/offset', [
        begin,
        relations,
        primaryKey,
        count(3),
    ]);
    
    const expected = ['/work.postgres/users/offset/2'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: list: page', async (t) => {
    const result = await listPath('/users/offset/2', [
        begin,
        relations,
        primaryKey,
        count(3),
        rows(row(3)),
    ]);
    
    const expected = ['/work.postgres/users/offset/2/3.json'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: list: file', async (t) => {
    const result = await listPath('/users/1.json', [
        begin,
        relations,
        primaryKey,
        rows(row(1)),
    ]);
    
    const expected = ['/work.postgres/users/1.json'];
    
    t.deepEqual(result, expected);
    t.end();
});
