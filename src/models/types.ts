export interface Product {
  id: string;
  title: string;
  price: number;
  createdDate: string;
  updatedDate: string;
  createdBy: string;
  updatedBy: string;
}

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  village: string;
  totalPurchases: number;
  totalDue: number;
  lastPurchaseDate: string;
}

export interface Payment {
  id: string;
  amount: number;
  date: string;
  mode: 'Cash' | 'Debit' | 'UPI';
  customerId?: string;
  saleId?: string;
}

export interface Sale {
  id: string;
  products: SaleItem[];
  totalAmount: number;
  paymentMode: 'Cash' | 'Debit' | 'UPI';
  customerId?: string;
  date: string;
  isPaid: boolean;
}

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  total: number;
}

export interface Expense {
  id: string;
  title: string;
  description?: string;
  amount: number;
  date: string;
  createdDate: string;
  updatedDate: string;
  createdBy: string;
  updatedBy: string;
}

export type TimeFrame = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'annual';

export interface Report {
  timeFrame: TimeFrame;
  startDate: string;
  endDate: string;
  totalSales: number;
  salesByProduct: {
    productId: string;
    productName: string;
    quantity: number;
    revenue: number;
  }[];
  salesByPaymentMode: {
    mode: 'Cash' | 'Debit' | 'UPI';
    count: number;
    total: number;
  }[];
}