const FOLDER = 'application/vnd.google-apps.folder';
const NATIVE = 'application/vnd.google-apps.';

export const FOLDER_MIME_TYPE = FOLDER;

export const toEntry = ({id, name, mimeType, size, modifiedTime}) => {
    const isDirectory = mimeType === FOLDER;
    const native = !isDirectory && mimeType.startsWith(NATIVE);
    
    return {
        id,
        name,
        size: Number(size || 0),
        date: new Date(modifiedTime),
        mode: isDirectory ? 0o755 : 0o644,
        owner: 'root',
        type: isDirectory ? 'directory' : 'file',
        native,
    };
};
