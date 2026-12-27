import {parseConfig} from '../parse-config/index.js';
import {resolvePath} from '../resolve-path/index.js';
import {withClient} from '../with-client/index.js';
import {findSource} from '../catalog/index.js';
import {decodeName} from '../file-name/index.js';
import {namedParams} from '../named-params/index.js';
import {toFsError} from '../to-fs-error/index.js';
import {fromJson} from '../values/index.js';
import {
    findRow,
    where,
    toKeyValues,
} from '../rows/index.js';

const transformItem = (row) => ({name, dataTypeID}) => [name, fromJson(row[name], dataTypeID)];
const {fromEntries} = Object;

const deleteDir = async (query, source, values, fail) => {
    const {dir} = source;
    
    if (!dir.remove)
        throw fail('EROFS');
    
    const {row, fields} = await findRow(query, source, values);
    
    if (!row)
        throw fail('ENOENT');
    
    const params = fromEntries(fields.map(transformItem(row)));
    
    const {text, values: args} = namedParams(dir.remove, {
        ...params,
        [dir.name]: values[0],
    });
    
    return await query(text, args);
};

const deleteRow = async (query, source, values) => {
    const text = `DELETE FROM ${source.from} WHERE ${where(source.columns)}`;
    return await query(text, toKeyValues(source, values));
};

export const remove = async (outerPath, innerPath, overrides = {}) => {
    const config = await parseConfig(outerPath, overrides);
    const fail = (code, detail) => toFsError(code, {
        syscall: 'unlink',
        path: innerPath,
        detail,
    });
    
    if (config.readonly)
        throw fail('EROFS');
    
    const path = resolvePath(innerPath, config.limit, 'unlink');
    
    if (path.type !== 'file')
        throw fail('EPERM');
    
    const drop = async (query) => {
        const source = await findSource(query, config, path.dir);
        const {length} = source.columns;
        const values = length && decodeName(path.file, length);
        
        if (!values)
            throw fail('ENOENT');
        
        const change = source.dir ? deleteDir : deleteRow;
        const {rowCount} = await change(query, source, values, fail);
        
        if (!rowCount)
            throw fail('ENOENT');
        
        if (rowCount > 1)
            throw fail('EINVAL', 'more than one row is affected');
    };
    
    await withClient(config, {
        readOnly: false,
    }, drop, overrides);
};
