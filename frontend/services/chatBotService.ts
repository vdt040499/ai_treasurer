import { api } from './api';

/**
 * Convert base64 string to File object
 */
const base64ToFile = (base64: string, mimeType: string, filename: string = 'image.jpg'): File => {
  // Remove data URL prefix if present
  const base64Data = base64.includes(',') ? base64.split(',')[1] : base64;
  
  // Convert base64 to binary
  const byteCharacters = atob(base64Data);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  
  // Create Blob and then File
  const blob = new Blob([byteArray], { type: mimeType });
  return new File([blob], filename, { type: mimeType });
};

/**
 * Process income image (base64 string) and create transaction
 */
export const topupTransaction = async (base64Data: string, mimeType: string = 'image/jpeg') => {
  // Convert base64 to File
  const file = base64ToFile(base64Data, mimeType, 'income-image.jpg');
  
  // Create FormData to send file
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await api.post('/ai/process-income-image', formData);
  
  return response.data;
};

/**
 * Process expense image (base64 string) and create transaction(s)
 */
export const processExpenseImage = async (base64Data: string, mimeType: string = 'image/jpeg') => {
  // Convert base64 to File
  const file = base64ToFile(base64Data, mimeType, 'expense-image.jpg');
  
  // Create FormData to send file
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await api.post('/ai/process-expense-image', formData);
  
  return response.data;
};
