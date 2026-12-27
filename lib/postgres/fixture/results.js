import {createMockClient} from './mock.js';

const {stringify} = JSON;

export const config = {
    url: 'postgres://localhost/app',
    limit: 2,
    dirs: {
        'user-posts': {
            name: 'post_id',
            read: 'SELECT * FROM posts',
            create: 'INSERT INTO posts (id, title) VALUES (:post_id, :title)',
            write: 'UPDATE posts SET title = :title WHERE id = :post_id',
            remove: 'DELETE FROM posts WHERE id = :post_id',
        },
    },
};

export const begin = {};

export const relations = {
    rows: [{
        name: 'users',
        kind: 'r',
    }, {
        name: 'logs',
        kind: 'r',
    }, {
        name: 'emails',
        kind: 'v',
    }],
};

export const primaryKey = {
    rows: [{
        indexrelid: 1,
        indisprimary: true,
        indnkeyatts: 1,
        attname: 'id',
        atttypid: 23,
        attnotnull: true,
    }],
};

export const noKey = {
    rows: [],
};

export const count = (n) => ({
    rows: [{
        count: String(n),
    }],
});

export const fields = [{
    name: 'id',
    dataTypeID: 23,
}, {
    name: 'title',
    dataTypeID: 25,
}, {
    name: 'data',
    dataTypeID: 3802,
}];

export const postFields = [{
    name: 'post_id',
    dataTypeID: 23,
}, {
    name: 'title',
    dataTypeID: 25,
}, {
    name: 'email',
    dataTypeID: 25,
}];

export const rows = (...items) => ({
    fields,
    rows: items,
});

export const posts = (...items) => ({
    fields: postFields,
    rows: items,
});

export const row = (id) => ({
    id,
    title: 'hello',
    data: null,
});

export const post = {
    post_id: 7,
    title: 'hello',
    email: 'a@b.c',
};

export const affected = (rowCount = 1) => ({
    rowCount,
});

export const setup = (results = [], overrides = {}) => {
    const mock = createMockClient(results);
    const readFile = async () => stringify({
        ...config,
        ...overrides,
    });
    
    return {
        ...mock,
        overrides: {
            Client: mock.Client,
            readFile,
        },
    };
};
