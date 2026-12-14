import { createBlobAssetHandlers, detectImageContentType } from './_blobAsset.js';

export const { GET, POST, DELETE } = createBlobAssetHandlers({
  apiPath: '/api/profile-photo',
  statePathname: 'portfolio/profile-state.json',
  blobPrefix: 'portfolio/profile/',
  defaultFileName: 'Navaneet Profile.jpg',
  defaultExt: '',
  filenameHeader: 'x-photo-filename',
  detectContentType: detectImageContentType,
  invalidTypeError: 'Invalid image. Please upload a JPG, PNG, or WebP photo.',
  assetLabel: 'Profile photo',
});
