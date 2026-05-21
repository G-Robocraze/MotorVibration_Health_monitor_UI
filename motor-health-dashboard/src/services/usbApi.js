import api from './api';

export const usbApi = {
  scanPorts: () => api.get('/usb/ports'),
  getStatus: () => api.get('/usb/status'),
  connect: (payload) => api.post('/usb/connect', payload),
  disconnect: () => api.post('/usb/disconnect'),
  sendCommand: (command) => api.post('/usb/command', { command }),
};
