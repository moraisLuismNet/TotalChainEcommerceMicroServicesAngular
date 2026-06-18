export interface IWhatsAppMessage {
  id: number;
  phoneNumber: string;
  message: string;
  orderId: number;
  status: string;
  retryCount: number;
  errorMessage?: string;
  createdAt: string;
  sentAt?: string;
  scheduledAt: string;
}
