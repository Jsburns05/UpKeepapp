export type WorkOrderStatus = "scheduled" | "in-progress" | "complete";

export type MoneyLineItem = {
  id: string;
  label: string;
  amount: number;
};

export type WorkOrderMoney = {
  taxRate: number; // 0.07
  lines: MoneyLineItem[];
  subtotal: number;
  tax: number;
  total: number;
};

export type InvoiceStatus = "draft" | "paid";

export type Invoice = {
  id: string;
  workOrderId: string;

  businessName: string;      // "UpKeep Home & Office Services"
  legalName: string;         // "JMB Solutions LLC"

  customerName?: string;
  customerId?: string;

  title: string;             // invoice title
  description?: string;      // from notes or custom

  taxRate: number;
  lines: MoneyLineItem[];

  subtotal: number;
  tax: number;
  total: number;

  status: InvoiceStatus;     // paid/unpaid
  paidAt?: string;

  createdAt: string;
  updatedAt: string;
};

export type WorkOrder = {
  id: string;
  title: string;

  customerName?: string;
  customerId?: string;

  status: WorkOrderStatus;
  scheduledFor?: string;
  notes?: string;

  mileage?: number;

  money?: WorkOrderMoney;     // ✅ money lines + totals
  invoiceId?: string;         // ✅ link to invoice

  createdAt: string;
  updatedAt: string;
};
