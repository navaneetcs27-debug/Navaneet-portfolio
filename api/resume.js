import { createBlobAssetHandlers, detectPdfContentType } from './_blobAsset.js';

export const { GET, POST, DELETE } = createBlobAssetHandlers({
  apiPath: '/api/resume',
  statePathname: 'portfolio/resume-state.json',
  blobPrefix: 'portfolio/',
  defaultFileName: 'Navaneet Resume.pdf',
  defaultExt: '.pdf',
  filenameHeader: 'x-resume-filename',
  detectContentType: detectPdfContentType,
  invalidTypeError: 'Invalid file. Please upload a valid PDF document.',
  assetLabel: 'Resume',
});
