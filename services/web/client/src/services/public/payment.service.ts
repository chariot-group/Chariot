import type { Products, ChariotProduct } from "@/types/publicPayment.type";

/**
 * Pack catalog of the public home page: a plain public request (no Keycloak, no axios) so the public pages stay
 * light (FR-public-site, Performance). The purchase itself happens in the app checkout.
 */
function paymentBaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_API_URL;
  if (!url) throw new Error("API URL is not defined. Set NEXT_PUBLIC_API_URL in your environment.");
  return `${url.replace(/\/$/, "")}/payment`;
}

class PaymentService {
  async fetchProducts(): Promise<Products> {
    const response = await fetch(`${paymentBaseUrl()}/stripe/products`, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`Products request failed (${response.status})`);
    const products = ((await response.json()) as { data: ChariotProduct[] }).data;

    return {
      recommended: products.find((product) => product.metadata?.type === "recommended"),
      unit: products.find((product) => product.metadata?.type === "unit"),
      other: products.filter((product) => product.metadata?.type !== "unit" && product.metadata?.type !== "recommended"),
    };
  }
}

const paymentService = new PaymentService();

export default paymentService;
