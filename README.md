# Redzip [![License][LicenseIMGURL]][LicenseURL] [![NPM version][NPMIMGURL]][NPMURL] [![Build Status][BuildStatusIMGURL]][BuildStatusURL] [![Coverage Status][CoverageIMGURL]][CoverageURL]

[NPMIMGURL]: https://img.shields.io/npm/v/redzip.svg?style=flat
[BuildStatusURL]: https://github.com/coderaiser/redzip/actions
[BuildStatusIMGURL]: https://github.com/coderaiser/redzip/workflows/CI/badge.svg
[LicenseIMGURL]: https://img.shields.io/badge/license-MIT-317BF9.svg?style=flat
[NPMURL]: https://npmjs.org/package/redzip "npm"
[BuildStatusURL]: https://travis-ci.org/coderaiser/redzip "Build Status"
[LicenseURL]: https://tldrlegal.com/license/mit-license "MIT License"
[CoverageURL]: https://coveralls.io/github/coderaiser/redzip?branch=master
[CoverageIMGURL]: https://coveralls.io/repos/coderaiser/redzip/badge.svg?branch=master&service=github

Work with:

- zip, tar, tar.gz, tar.bz2, and rar archives;
- FAT and ext2/3/4 images (`.img`, `.fat`, `.ext2`);
- a Dropbox account (`.dropbox`);
- a Google Drive account (`.gdrive`);
- a Postgres database (`.postgres`).

Use each one like a regular file or a regular directory.

Supported path patterns:

- `/home/user/hello.zip/readme.md`
- `/home/user/disk.img/file.txt`
- `/home/user/disk.fat/file.txt`
- `/home/user/disk.ext2/file.txt`
- `/home/user/hello.tar/file.txt`
- `/home/user/hello.tar.gz/file.txt`
- `/home/user/hello.tar.bz2/file.txt`
- `/home/user/hello.rar/file.txt`
- `/home/user/work.dropbox/file.txt`
- `/home/user/work.gdrive/file.txt`
- `/home/user/work.postgres/users/ivan@example.com.json`

## Install

```
npm i redzip -g
```

## CLI

### Usage

```
Usage: redzip [command] [path]

Commands: 
   read [path]    read a file, or list a directory, inside or outside an archive
   write [path]   write stdin to [path]
   remove [path]  remove [path]
   connect [path] run OAuth for an existing .dropbox/.gdrive file, in place

Options: 
   --help, -h     show help
   --version, -v  show version
```

`read`, `write` and `remove` work both on plain paths and on paths inside an archive, the
same way the rest of this README does:

```
redzip read hello.zip/a.txt
cat package.json | redzip write hello.tar/abc/readme.txt
redzip remove hello.rar/abc/readme.txt
```

`write` cannot create an archive that does not already exist — `hello.tar`, `hello.zip` and
`hello.rar` themselves have to exist first; only paths *inside* an existing archive are
created or overwritten.

### Examples

`connect` fills in a `.dropbox`/`.gdrive` file you've already started. Create the file first
with your own app's credentials — Dropbox doesn't allow a shared app key (every connection
would compete for the same rate limit), so there's no default to fall back on:

```
echo '{"client_id": "your-dropbox-app-key"}' > hello.dropbox
redzip connect hello.dropbox
```

`connect` opens your browser for the provider's consent screen, catches the redirect on
`http://localhost:1337` (override with `REDZIP_PORT`), and writes the resulting
`refresh_token` into `hello.dropbox` itself — your `client_id` stays, nothing else is
overwritten. Register your own app once per provider:

- Dropbox: [dropbox.com/developers/apps](https://www.dropbox.com/developers/apps), "Scoped access", redirect URI `http://localhost:1337/`.
- Google Drive: [console.cloud.google.com/apis/credentials](https://console.cloud.google.com/apis/credentials), "Desktop app" OAuth client — a `.gdrive` file needs both `client_id` and `client_secret`:

```
echo '{"client_id": "...", "client_secret": "..."}' > world.gdrive
redzip connect world.gdrive
```

Running `connect` over SSH, on a VPS with no browser: `connect` always prints the
authorization URL to the console, so copy it into a browser on your own machine even if
nothing opens automatically. Before running `connect`, forward the callback port over the
same SSH connection, so your browser's redirect reaches the VPS:

```
ssh -L 1337:localhost:1337 user@your-vps
```

(match the port to `REDZIP_PORT` if you set one). Then run `redzip connect hello.dropbox` on
the VPS as usual, and open the printed URL on your laptop.

## API

### read(path[, options])

- **path** - `string`
- **options** - `object` can contain:
  - `sort` - sort by: name, size, date
  - `order` - "asc" or "desc" for ascending and descending order (default: "asc")
  - `type` - when "raw" returns not formatted result
  - `root` - root directory to cut from result

#### Example

```js
import * as redzip from 'redzip';

const sort = 'size';
const order = 'desc';
const type = 'raw';
const dirPath = '/home/coderaiser/hello.zip/hello/';
const path = '/home/coderaiser/hello.zip/hello.txt';

const dirStream = await redzip.read(dirPath, {
    type,
    sort,
    order,
});

console.log(dirStream.type);
// outputs
'directory';

console.log(dirStream.contentLength);

// outputs
280;

dirStream.pipe(process.stdout);

// outputs
({
    path: '/',
    files: [{
        name: 'redzip.js',
        size: 4735,
        date: 1_377_248_899_000,
        owner: 0,
        mode: 0,
    }, {
        name: 'readify.js',
        size: 3735,
        date: 1_377_248_899_000,
        owner: 0,
        mode: 0,
    }],
});

dirStream.files;
// returns
[{
    name: 'redzip.js',
    size: 4735,
    date: 1_377_248_899_000,
    owner: 0,
    mode: 0,
}, {
    name: 'readify.js',
    size: 3735,
    date: 1_377_248_899_000,
    owner: 0,
    mode: 0,
}];

dirStream.path;
// returns
'/';

const fileStream = await redzip.read(path);
console.log(fileStream.type);
// outputs
'file';

fileStream.pipe(process.stdout);
// outputs
'hello';

console.log(fileStream.contentLength);

// outputs
6;
```

### readSize(path[, options])

- **path** - `string`
- **options** - `object` can contain:
  - `type` - when "raw" returns not formatted result

```js
const fileStream = readSize('/hello/world.zip/readme.md');

fileStream.pipe(process.stdout);
// outputs
'10kb';

fileStream.contentLength; // 4
```

### readStat(path[, options])

- **path** - `string`

```js
const stat = readStat('/hello/world.zip/readme.md');

// returns
({
    date: '2021-01-18T22:00:00.000Z',
    mode: 1_107_099_648,
    name: 'readme.md',
    owner: 0,
    size: 0,
    type: 'file',
});
```

### write(path[, data], options)

When you need to save `string`, or `Buffer` use [Readable.from](https://nodejs.org/dist/latest-v17.x/docs/api/stream.html#streamreadablefromiterable-options).

- **path** - `string`
- **data** - `stream`
- **options** - `object` can contain:
  - `unzip` - unzip file content before writing
  - `mode` - set permissions mode (optional)
  - `date` - date of modication
  - `limit` - max size in bytes of the content buffered in memory, `100MB` by default; throws `EFBIG` when exceeded (used by `.fat` and `.tar.bz2` paths)

#### Example

```js
import {Readable} from 'node:stream';
import {createGzip} from 'node:zlib';
import {write} from 'redzip';
import pullout from 'pullout';

const dirPath = '/home/coderaiser/hello.zip/hello/';
await write(dirPath);
// returns
'save: ok("hello")';

const path = '/home/coderaiser/hello.zip/hello.txt';
const writeStream = await write(path, Readable.from('hello'));

await pullout(writeStream);
// returns
'save: ok("hello")';

await pullout(await read(path));
// returns
'hello';

const zipStream = Readable
    .from('hello')
    .pipe(createGzip());

await write(path, zipStream, {
    unzip: true,
});
const readStream = await read(path);
await pullout(readStream);
// returns
'hello';
```

### remove(path)

- **path** - `string`

#### Example

```js
import {remove} from 'redzip';
import pullout from 'pullout';

const dirPath = '/home/coderaiser/hello.zip/hello/';
await remove(dirPath);

const path = '/home/coderaiser/hello.zip/hello.txt';
await remove(path);
```

### list(path)

- **path** - `string`

#### Example

```js
import {list} from 'redzip';

const dirPath = '/home/coderaiser/hello.zip/hello/';
await list(dirPath);
// returns
[
    '/Users/coderaiser/hello.zip/hello/world.txt',
];
```

## FAT images

A path containing a `.fat` file works the same way a path containing a `.zip` file does, for
every function above: `read`, `readSize`, `readStat`, `write`, `remove`, `list`. Detection is
by the `.fat` extension in the path, the same way `.zip` is detected today.

#### Example

```js
import {Readable} from 'node:stream';
import {
    read,
    write,
    remove,
} from 'redzip';
import pullout from 'pullout';

const path = '/home/coderaiser/disk.fat/hello.txt';

await write(path, Readable.from('hello'));
await pullout(await read(path));
// returns
'hello';

await remove(path);
```

A `.fat` image holds a real FAT12/FAT16/FAT32 filesystem (the kind used on floppy disks, SD
cards, and USB sticks formatted "FAT"), read and written through
[`fatfs-wasm`](https://github.com/parkertomatoes/fatfs-wasm). Unlike the zip backend, which
streams entries one at a time, every `write` or `remove` against a `.fat` path reads the whole
image into memory, changes it, and writes the whole image back — fine for a floppy-sized
image, slow for a multi-gigabyte one.

## ext2, ext3 and ext4 images

A path containing an `.ext2` file works the same way a path containing a `.zip` file does, for
every function above: `read`, `readSize`, `readStat`, `write`, `remove`, `list`. Detection is
by the `.ext2` extension in the path, the same way `.zip` is detected today. Despite the
extension name, the image can hold an ext2, ext3 or ext4 filesystem — all three are read and
written through the same [`ext2fs`](https://github.com/balena-io-modules/node-ext2fs) library.

#### Example

```js
import {Readable} from 'node:stream';
import {
    read,
    write,
    remove,
} from 'redzip';
import pullout from 'pullout';

const path = '/home/coderaiser/disk.ext2/hello.txt';

await write(path, Readable.from('hello'));
await pullout(await read(path));
// returns
'hello';

await remove(path);
```

Unlike `.fat`, an `.ext2` path is not read and rewritten whole on every `write` or `remove`:
`ext2fs` mounts the image and performs the change directly against it, so an `.ext2` image can
be far larger than a `.fat` one without every write becoming slower.

## FAT or ext2/3/4 images with a `.img` extension

A `.img` extension does not say by itself which filesystem the image holds, so a path
containing a `.img` file is tried as a FAT image first; if the image does not hold a FAT
filesystem, it is tried again as an ext2, ext3 or ext4 image. Any other error from the FAT
attempt (a missing path inside an image that is genuinely FAT, say) is not masked by this
fallback and is thrown as-is. Detection costs an extra mount attempt the first time a `.img`
path is used, compared to naming the image `.fat` or `.ext2` directly.

## tar, tar.gz and tar.bz2 archives

A path containing a `.tar`, `.tar.gz` or `.tar.bz2` file works the same way a path containing a `.zip` file does, for
every function above: `read`, `readSize`, `readStat`, `write`, `remove`, `list`. Detection is
by the `.tar`, `.tar.gz` or `.tar.bz2` extension in the path.

#### Example

```js
import {Readable} from 'node:stream';
import {
    read,
    write,
    remove,
} from 'redzip';
import pullout from 'pullout';

const tarPath = '/home/coderaiser/hello.tar/hello.txt';
const tarGzPath = '/home/coderaiser/hello.tar.gz/hello.txt';
const tarBz2Path = '/home/coderaiser/hello.tar.bz2/hello.txt';

await write(tarPath, Readable.from('hello'));
await pullout(await read(tarPath));
// returns
'hello';

await write(tarGzPath, Readable.from('hello'));
await remove(tarGzPath);

await write(tarBz2Path, Readable.from('hello'));
await pullout(await read(tarBz2Path));
// returns
'hello';
```

The archive has to exist already. Tar has no index and no in-place changes, so reading one
entry streams the archive from the start, and every `write` or `remove` rebuilds the whole
archive. Read through [`tar-stream`](https://github.com/mafintosh/tar-stream).

Reading `.tar.bz2` streams through [`unbzip2-stream`](https://github.com/regular/unbzip2-stream).
No maintained package compresses bzip2 as a stream, so `write` and `remove` on a `.tar.bz2`
buffer the rebuilt, uncompressed tar in memory and compress it once with
[`bzip2-wasm`](https://github.com/misterhat/bzip2-wasm). The buffer is limited to `100MB`
by default: past it the call throws an error with `code: 'EFBIG'`. Pass `{limit}` in `write`
options to change it.

`.fat` and `.ext2` writes are limited the same way: the content passed to `write` is buffered
in memory before it is written to the image, so it can not be larger than `options.limit`
(`100MB` by default, error `code: 'EFBIG'`).

## rar archives

A path containing a `.rar` file works the same way a path containing a `.zip` file does, for
every function above: `read`, `readSize`, `readStat`, `write`, `remove`, `list`. Unlike
read-only RAR tools, `write` and `remove` are supported too.

#### Example

```js
import {Readable} from 'node:stream';
import {
    read,
    write,
    remove,
} from 'redzip';
import pullout from 'pullout';

const path = '/home/coderaiser/hello.rar/hello.txt';

await write(path, Readable.from('hello'));
await pullout(await read(path));
// returns
'hello';

await remove(path);
```

The archive has to exist already. `mode` is synthesized (`0o644` for files, `0o755` for
directories), and every `write` or `remove` rebuilds the whole archive in memory. Read and
written through [`@bitplane/rars`](https://www.npmjs.com/package/@bitplane/rars).

## Dropbox

A path with a `.dropbox` file in it works like a path with a `.zip` file in it. Use `read`,
`readSize`, `readStat`, `write`, `remove`, and `list` the same way for both.

The `.dropbox` file is the mount point. It holds one access token, as JSON:

```json
{
    "token": "sl.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
}
```

#### Example

```js
import {Readable} from 'node:stream';
import {
    read,
    write,
    remove,
} from 'redzip';
import pullout from 'pullout';

const path = '/home/coderaiser/work.dropbox/Photos/hello.txt';

await write(path, Readable.from('hello'));
await pullout(await read(path));
// returns
'hello';

await remove(path);
```

Get a token from the [Dropbox App Console](https://www.dropbox.com/developers/apps):

1. Create an app. Choose "Scoped access".
2. Turn on these permissions: `files.metadata.read`, `files.content.read`,
   `files.content.write`.
3. Open "OAuth 2 → Generated access token". Click "Generate".

A token made this way expires after a few hours, unless your app type gives you a
no-expiration option. For a long-running setup, use the OAuth refresh-token flow instead.
Store the resulting access token in the `.dropbox` file.

Follow these rules:

- The `.dropbox` file holds a plain-text secret. Set its permissions to `600`. `redzip`
  does not change them for you.
- Dropbox has no per-file stat call. `readStat` and `read` list the parent folder first.
  `readSize` and `list` walk a folder one level at a time — one request per folder.
- Names match case-sensitively. Dropbox itself does not.
- A path cannot open an archive that sits inside a Dropbox path
  (`work.dropbox/a.zip/b.txt`). `redzip` does not support this.
- When a path holds two markers, the first one wins. The rest of the path stays as plain
  text under that first marker. `redzip` does not look for a second marker inside it.
- To copy a file from one account to another, read it from one `.dropbox` path. Write it to
  the other `.dropbox` path. There is no direct server-side copy.

## Google Drive

A path with a `.gdrive` file in it works like a path with a `.zip` file in it. Use `read`,
`readSize`, `readStat`, `write`, `remove`, and `list` the same way for both.

The `.gdrive` file is the mount point. It holds an OAuth client and a refresh token, as JSON:

```json
{
    "client_id": "123456789.apps.googleusercontent.com",
    "client_secret": "GOCSPX-xxxxxxxxxxxxxxxx",
    "refresh_token": "1//0xxxxxxxxxxxxxxxxxxxx"
}
```

#### Example

```js
import {Readable} from 'node:stream';
import {
    read,
    write,
    remove,
} from 'redzip';
import pullout from 'pullout';

const path = '/home/coderaiser/work.gdrive/Docs/hello.txt';

await write(path, Readable.from('hello'));
await pullout(await read(path));
// returns
'hello';

await remove(path);
```

Get the three values:

1. In the [Google Cloud Console](https://console.cloud.google.com/), make a project.
   Turn on the "Google Drive API".
2. Configure the OAuth consent screen. Publish the app ("In production"). A refresh token
   from an app in "Testing" status expires after seven days.
3. Make an OAuth client ID of type "Web application". Add
   `https://developers.google.com/oauthplayground` as an authorized redirect URI.
4. Open the [OAuth 2.0 Playground](https://developers.google.com/oauthplayground). Click the
   gear icon. Select "Use your own OAuth credentials". Enter the client ID and the client secret.
5. Select the scope `https://www.googleapis.com/auth/drive`. Click "Authorize APIs".
6. Click "Exchange authorization code for tokens". Copy the refresh token.

Follow these rules:

- The `.gdrive` file holds plain-text secrets. Set its permissions to `600`. `redzip`
  does not change them for you.
- Drive uses IDs, not paths. `redzip` finds an entry with one request for each path
  segment. `readSize` and `list` walk a folder one level at a time.
- Names match case-sensitively. Drive itself does not.
- Drive allows two entries with one name in one folder. `redzip` throws `EEXIST` for such a path.
- A native Google file (Docs, Sheets, shortcut) shows in a list with size `0`. `read` and
  `write` throw `ENOTSUP` for it.
- `write` needs an existing parent folder. It does not make parent folders.
  Make a folder first: `write(path)` with no stream.
- `remove` moves the entry to the trash. It does not delete the entry for good.
- Only "My Drive" is supported. Shared drives and "Shared with me" are not.
- A path cannot open an archive that sits inside a Google Drive path
  (`work.gdrive/a.zip/b.txt`). `redzip` does not support this.
- When a path holds two markers, the first one wins. The rest of the path stays as plain
  text under that first marker. `redzip` does not look for a second marker inside it.
- `redzip` keeps up to 100 clients in memory, one for each set of credentials. The oldest
  client leaves first. A client gets a new access token when the old one expires.
- To copy a file from one account to another, read it from one `.gdrive` path. Write it to
  the other `.gdrive` path. There is no direct server-side copy.

## Postgres

A path with a `.postgres` file in it shows a database as a directory tree. Each row is one JSON
file. Use `read`, `readSize`, `readStat`, `write`, `remove`, and `list` the same way as for
the other backends.

### Configuration

The `.postgres` file is the mount point. It holds JSON:

```json
{
    "url": "postgres://user:pass@localhost:5432/app",
    "schema": "public",
    "limit": 100,
    "readonly": false,
    "names": {
        "users": "email",
        "active-users": "email"
    },
    "dirs": {
        "user-posts": {
            "name": "post_id",
            "read": "SELECT p.id AS post_id, u.email, p.title, p.user_id FROM users u JOIN posts p ON p.user_id = u.id",
            "create": "INSERT INTO posts (id, user_id, title) VALUES (:post_id, :user_id, :title)",
            "write": "UPDATE posts SET title = :title WHERE id = :post_id",
            "remove": "DELETE FROM posts WHERE id = :post_id"
        }
    }
}
```

| Key | Required | Default | Function |
|---|---|---|---|
| `url` | yes | | Connection string |
| `schema` | no | `public` | Schema to show |
| `limit` | no | `100` | Page size, a positive integer |
| `readonly` | no | `false` | If `true`, `write` and `remove` throw `EROFS` |
| `names` | no | `{}` | File name column for a table or view |
| `dirs` | no | `{}` | Directories that SQL defines |

Each `dirs` item needs `name` and `read`. `create`, `write` and `remove` are optional.

### Directory tree

```
work.postgres/
    users/                      table
        ivan@example.com.json
        offset/
            100/                rows 101 to 200
            200/
    active-users/               view
    user-posts/                 dirs item
```

A file name comes from the column in `names`, or from the primary key. The values of a composite
key are joined with `,`. In a value, `%`, `/` and `,` are written as `%25`, `%2F` and `%2C`. A
table or view without a name column is an empty directory.

### Example

```js
import {Readable} from 'node:stream';
import {read, write} from 'redzip';
import {pullout} from 'pullout';

const path = '/home/coderaiser/work.postgres/users/ivan@example.com.json';
const user = JSON.parse(await pullout(await read(path)));

await write(path, Readable.from(JSON.stringify({
    ...user,
    name: 'Ivan',
})));
```

Follow these rules:

- The `.postgres` file holds a password. Set its permissions to `600`. `redzip` does not
  change them for you.
- The SQL in `dirs` runs with the rights of the database user.
- For production, use `readonly: true` and a read-only database role.
- `redzip` never creates, changes or removes a table or a column.

Limits:

- There is no rename operation.
- A row can move to a different page after an insert or delete.
- High offsets are slow.
- A write can replace a change that a different user made after you read the file.
- A JSON number larger than the JavaScript safe integer loses precision inside `json` and `jsonb`.
- A page can use much memory if rows are large.
- You cannot create a row by name in a `GENERATED ALWAYS` identity column. Postgres returns an error.

## Related

- [readify](https://github.com/coderaiser/readify "readify") - read directory content with file attributes: size, date, owner, mode
- [readbox](https://github.com/coderaiser/readbox "readbox") - read file or directory from `dropbox`

## License

MIT
