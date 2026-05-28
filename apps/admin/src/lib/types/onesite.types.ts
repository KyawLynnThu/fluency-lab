export enum SERVICE_TYPE {
  MENU_TEMPLATE_SALE = 'MENU_TEMPLATE_SALE',
  MENU_CREATE_STORE = 'MENU_CREATE_STORE',
  MENU_MAINTAIN_FEE = 'MENU_MAINTAIN_FEE',
  MENU_HOSTING_FEE = 'MENU_HOSTING_FEE',
  MENU_SERVER_FEE = 'MENU_SERVER_FEE',
  MENU_STORE_UPGRADE = 'MENU_STORE_UPGRADE',
}

export interface MakePaymentRes {
  status: boolean;
  statusCode: number;
  messages: string[];
  data?: {
    pay_status: number;
  };
}

export interface WalletRes {
  data: {
    id: number;
    code: string;
    customer_id: string;
    createdAt: string;
    updatedAt: string;
    status: string;
    amount: number;
    holding_amount: number;
  };
}

export interface MakePaymentRes {
  status: boolean;
  statusCode: number;
  messages: string[];
  data?: {
    pay_status: number;
  };
}
