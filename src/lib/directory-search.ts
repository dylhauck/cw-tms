import type { Prisma } from "@/generated/prisma/client";

export type DirectoryParams = Record<string, string | string[] | undefined>;
export const DIRECTORY_PAGE_SIZE = 25;
export function directoryQuery(params: DirectoryParams, key: string): string {
  const value = params[key];
  return (Array.isArray(value) ? value[0] : value)?.trim().slice(0, 200) ?? "";
}
export function directoryPage(params: DirectoryParams, total: number) {
  const raw = directoryQuery(params, "page");
  const requested = /^\d+$/.test(raw) ? Number(raw) : 1;
  const pages = Math.max(1, Math.ceil(total / DIRECTORY_PAGE_SIZE));
  const page = Math.max(1, Math.min(pages, requested));
  return { page, pages, total, skip: (page - 1) * DIRECTORY_PAGE_SIZE, take: DIRECTORY_PAGE_SIZE };
}
export function directorySearch(value: string) {
  return value.split(/\s+/).filter(Boolean);
}
const contains = (value: string) => ({ contains: value, mode: "insensitive" as const });

export function companyDirectoryWhere(q: string): Prisma.CustomerWhereInput {
  return { AND: directorySearch(q).map(term => ({ OR: [
    { name: contains(term) }, { email: contains(term) }, { phone: contains(term) },
    { physicalAddress: contains(term) }, { physicalAddress2: contains(term) },
    { physicalCity: contains(term) }, { physicalState: contains(term) }, { physicalZip: contains(term) },
  ] })) };
}
export function staffDirectoryWhere(q: string, customerId?: string): Prisma.UserWhereInput {
  return { userType: "CUSTOMER", customerId: customerId ?? { not: null }, AND: directorySearch(q).map(term => ({ OR: [
    { firstName: contains(term) }, { lastName: contains(term) }, { title: contains(term) },
    { email: contains(term) }, { officePhone: contains(term) }, { mobilePhone: contains(term) },
    { customer: { is: { name: contains(term) } } },
  ] })) };
}
export function commodityDirectoryWhere(customerId: string, description: string, nmfc: string): Prisma.CommodityWhereInput {
  return { customerId, AND: [
    ...directorySearch(description).map(term => ({ OR: [{ name: contains(term) }, { description: contains(term) }] })),
    ...(nmfc ? [{ nmfc: contains(nmfc) }] : []),
  ] };
}

export function internalStaffDirectoryWhere(q: string): Prisma.UserWhereInput {
  return { userType: "STAFF", AND: directorySearch(q).map(term => ({ OR: [
    { firstName: contains(term) }, { lastName: contains(term) }, { title: contains(term) },
    { email: contains(term) }, { officePhone: contains(term) }, { mobilePhone: contains(term) },
  ] })) };
}
