import { api } from './api';

export interface CreatePaymentRequest {
  amount: number;
  description: string;
  user_id: number;
}

export interface CreatePaymentResponse {
  checkoutUrl: string;
  orderCode: number;
  transaction_id: number;
}

export const createPaymentLink = async (data: CreatePaymentRequest): Promise<CreatePaymentResponse> => {
  const response = await api.post<CreatePaymentResponse>('/payments/create-link', data);
  return response.data;
};
