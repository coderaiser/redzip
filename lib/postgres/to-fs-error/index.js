const MESSAGES = {
    ENOENT: 'no such file or directory',
    EINVAL: 'invalid argument',
    EROFS: 'read-only file system',
    EPERM: 'operation not permitted',
};

const {assign} = Object;

export const toFsError = (code, {syscall, path, detail}) => {
    const suffix = detail ? `: ${detail}` : '';
    const error = Error(`${code}: ${MESSAGES[code]}, ${syscall} '${path}'${suffix}`);
    
    return assign(error, {
        code,
        path,
    });
};
