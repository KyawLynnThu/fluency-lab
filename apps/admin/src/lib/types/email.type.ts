export const MAIL_TEMPLATES_NAMES = {
  SERVER_FEE_INVOICE: 'server-fee-invoice-email',
  SERVER_SUCCESS_PAYMENT: 'server-success-payment-email',
  SERVER_OVERDUE_PAYMENT: 'server-overdue-payment-email',
  HOSTING_OVERDUE_PAYMENT: 'hosting-overdue-payment-email',
  STORE_DELETED: 'store-deleted-email',
  STORE_DELETED_OVERDUE: 'store-deleted-overdue-email',
};

export type ServerBillingPeriod = {
  start_date: Date;
  end_date: Date;
  invoice_month: string;
};
