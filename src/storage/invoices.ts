import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Invoice } from "../data/types";

const KEY = "tasklab_invoices_v1";

async function saveAll(items: Invoice[]) {
  await AsyncStorage.setItem(KEY, JSON.stringify(items ?? []));
}

export async function loadInvoices(): Promise<Invoice[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Invoice[]) : [];
  } catch {
    return [];
  }
}

export async function getInvoiceById(id: string): Promise<Invoice | null> {
  const all = await loadInvoices();
  return all.find((x) => String(x.id) === String(id)) ?? null;
}

export async function findInvoiceByWorkOrderId(workOrderId: string): Promise<Invoice | null> {
  const all = await loadInvoices();
  return all.find((x) => String(x.workOrderId) === String(workOrderId)) ?? null;
}

export async function createInvoice(inv: Invoice): Promise<Invoice> {
  const all = await loadInvoices();
  all.unshift(inv);
  await saveAll(all);
  return inv;
}

export async function updateInvoice(id: string, patch: Partial<Invoice>): Promise<Invoice | null> {
  const all = await loadInvoices();
  const idx = all.findIndex((x) => String(x.id) === String(id));
  if (idx < 0) return null;

  const next: Invoice = {
    ...all[idx],
    ...patch,
    id: all[idx].id,
    updatedAt: new Date().toISOString(),
  };

  all[idx] = next;
  await saveAll(all);
  return next;
}

export async function deleteInvoice(id: string): Promise<boolean> {
  const all = await loadInvoices();
  const next = all.filter((x) => String(x.id) !== String(id));
  if (next.length === all.length) return false;
  await saveAll(next);
  return true;
}
