import api from './api.js';

export const uploadFile = (file, onProgress) => {
  const form = new FormData();
  form.append('file', file);
  return api
    .post('/files/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (onProgress && e.total) {
          onProgress(Math.round((e.loaded * 100) / e.total));
        }
      },
    })
    .then((r) => r.data.data.file);
};

export const listFiles = () =>
  api.get('/files').then((r) => r.data.data.files);

export const getFileStatus = (id) =>
  api.get(`/files/${id}/status`).then((r) => r.data.data);

export const deleteFile = (id) =>
  api.delete(`/files/${id}`).then((r) => r.data.data);
