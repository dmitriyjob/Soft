import {binaryScene} from './binary.js?v=1b7376780946';
import {introduction} from './intro.js?v=1b7376780946';
import {scenes as allScenes,chapters as allChapters} from './content.js?v=1b7376780946';
export const sourceNumbers=[4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 24, 27, 29, 30, 31, 32, 33, 34, 35, 36, 38, 39];
export const scenes=[...introduction,...sourceNumbers.flatMap(n=>n===18?[binaryScene,{...allScenes[n-1],sourceNumber:n}]:[{...allScenes[n-1],sourceNumber:n}])];
export const chapters=allChapters;
