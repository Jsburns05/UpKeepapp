// src/data/customers.ts
export type Customer = {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
};
