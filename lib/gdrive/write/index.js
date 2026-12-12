import {pipeline} from 'node:stream';
import {createGunzip} from 'node:zlib';
import {tryToCatch} from 'try-to-catch';
import {createDrive} from '../create-drive/index.js';
import {findChild, findEntry} from '../find-entry/index.js';
import {toSegments} from '../to-segments/index.js';
import {FOLDER_MIME_TYPE} from '../to-entry/index.js';
import {createFsError, toFsError} from '../to-fs-error/index.js';

const noop = () => {};
const toBody = (stream, unzip) => unzip ? pipeline(stream, createGunzip(), noop) : stream;

const checkFree = (existing, {syscall, path}) => {
    if (existing)
        throw createFsError('EEXIST', 'file already exists', syscall, path);
};

const checkTarget = (existing, {syscall, path}) => {
    if (!existing)
        return;
    
    if (existing.type === 'directory')
        throw createFsError('EISDIR', 'illegal operation on a directory', syscall, path);
    
    if (existing.native)
        throw createFsError('ENOTSUP', 'native Google file has no content', syscall, path);
};

const makeFolder = (drive, {parentId, name}) => drive.files.create({
    requestBody: {
        name,
        parents: [parentId],
        mimeType: FOLDER_MIME_TYPE,
    },
    fields: 'id',
});

const saveFile = (drive, {parentId, name, existing, stream, unzip}) => {
    const media = {
        body: toBody(stream, unzip),
    };
    
    if (existing)
        return drive.files.update({
            fileId: existing.id,
            media,
            fields: 'id',
        });
    
    return drive.files.create({
        requestBody: {
            name,
            parents: [parentId],
        },
        media,
        fields: 'id',
    });
};

const operations = {
    file: {
        syscall: 'open',
        check: checkTarget,
        save: saveFile,
    },
    folder: {
        syscall: 'mkdir',
        check: checkFree,
        save: makeFolder,
    },
};

export default async (outerPath, innerPath, stream, options = {}, overrides = {}) => {
    const {unzip} = options;
    const segments = toSegments(innerPath);
    
    if (!segments.length)
        throw createFsError('EISDIR', 'illegal operation on a directory', 'open', innerPath);
    
    const {
        syscall,
        check,
        save,
    } = operations[stream ? 'file' : 'folder'];
    
    const context = {
        syscall,
        path: innerPath,
    };
    
    const name = segments.at(-1);
    
    const dir = segments
        .slice(0, -1)
        .join('/');
    
    const parentPath = `/${dir}`;
    
    const drive = await createDrive(outerPath, overrides);
    const parent = await findEntry(drive, parentPath, syscall);
    
    if (parent.type !== 'directory')
        throw createFsError('ENOTDIR', 'not a directory', syscall, innerPath);
    
    const existing = await findChild(drive, parent.id, name, context);
    
    check(existing, context);
    
    const [error] = await tryToCatch(() => save(drive, {
        parentId: parent.id,
        name,
        existing,
        stream,
        unzip,
    }));
    
    if (error)
        throw toFsError(error, context);
};
