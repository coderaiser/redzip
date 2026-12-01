import * as zip from './zip/index.js';
import * as local from './local/index.js';
import * as fat from './fat/index.js';
import {tar, tarGz} from './tar/index.js';
import * as rar from './rar/index.js';

export const backends = [{
    name: 'zip',
    extension: '.zip',
    module: zip,
}, {
    name: 'fat',
    extension: '.fat',
    module: fat,
}, {
    name: 'tar',
    extension: '.tar',
    module: tar,
}, {
    name: 'tar.gz',
    extension: '.tar.gz',
    module: tarGz,
}, {
    name: 'rar',
    extension: '.rar',
    module: rar,
}];

export const localBackend = local;
