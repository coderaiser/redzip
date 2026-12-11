const {assign} = Object;

export const createEnoent = (syscall, path) => {
    const error = Error(`ENOENT: no such file or directory, ${syscall} '${path}'`);
    
    return assign(error, {
        code: 'ENOENT',
        path,
    });
};

export const toFsError = (error, {syscall, path}) => {
    if (error.message.includes('not_found'))
        return createEnoent(syscall, path);
    
    return error;
};
