const {assign} = Object;

export const createFsError = (code, text, syscall, path) => {
    const error = Error(`${code}: ${text}, ${syscall} '${path}'`);
    
    return assign(error, {
        code,
        path,
    });
};

export const createEnoent = (syscall, path) => createFsError('ENOENT', 'no such file or directory', syscall, path);

const getStatus = ({status, code}) => Number(status || code);

export const toFsError = (error, {syscall, path}) => {
    const status = getStatus(error);
    
    if (status === 404)
        return createEnoent(syscall, path);
    
    if (status === 401 || error.message.includes('invalid_grant'))
        return createFsError('EACCES', 'permission denied', syscall, path);
    
    return error;
};
