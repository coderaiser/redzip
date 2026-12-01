import * as zip from './zip/index.js';
import * as local from './local/index.js';
import * as fat from './fat/index.js';

export const backends = [{
    name: 'zip',
    extension: '.zip',
    module: zip,
}, {
    name: 'fat',
    extension: '.fat',
    module: fat,
}];

export const localBackend = local;
