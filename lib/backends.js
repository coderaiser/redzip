import * as zip from './zip/index.js';
import * as local from './local/index.js';
import * as fat from './fat/index.js';
import * as ext2 from './ext2/index.js';
import * as img from './img/index.js';
import {
    tar,
    tarGz,
    tarBzip2,
} from './tar/index.js';
import * as rar from './rar/index.js';
import * as dropbox from './dropbox/index.js';
import * as gdrive from './gdrive/index.js';
import * as postgres from './postgres/index.js';

export const backends = [{
    name: 'zip',
    extension: '.zip',
    module: zip,
}, {
    name: 'fat',
    extension: '.fat',
    module: fat,
}, {
    name: 'ext2',
    extension: '.ext2',
    module: ext2,
}, {
    name: 'img',
    extension: '.img',
    module: img,
}, {
    name: 'tar',
    extension: '.tar',
    module: tar,
}, {
    name: 'tar.gz',
    extension: '.tar.gz',
    module: tarGz,
}, {
    name: 'tar.bz2',
    extension: '.tar.bz2',
    module: tarBzip2,
}, {
    name: 'rar',
    extension: '.rar',
    module: rar,
}, {
    name: 'dropbox',
    extension: '.dropbox',
    module: dropbox,
}, {
    name: 'gdrive',
    extension: '.gdrive',
    module: gdrive,
}, {
    name: 'postgres',
    extension: '.postgres',
    module: postgres,
}];

export const localBackend = local;
