import {tryToCatch} from 'try-to-catch';
import {toFsError} from '../to-fs-error/index.js';

const FIELDS = 'nextPageToken, files(id, name, mimeType, size, modifiedTime)';
const PAGE_SIZE = 1000;

export const queryFiles = async (drive, q, context) => {
    const files = [];
    let pageToken;
    
    do {
        const list = () => drive.files.list({
            q,
            fields: FIELDS,
            pageSize: PAGE_SIZE,
            pageToken,
        });
        
        const [error, response] = await tryToCatch(list);
        
        if (error)
            throw toFsError(error, context);
        
        files.push(...response.data.files);
        pageToken = response.data.nextPageToken;
    } while (pageToken);
    
    return files;
};
