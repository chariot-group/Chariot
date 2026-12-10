export interface ChariotPrice {
  id: string;
  currency: string;
  unit_amount: number | null;
}

export interface ChariotProduct {
  id: string;
  name: string;
  description: string | null;
  active?: boolean;
  metadata?: {
    type?: string;
    token_number?: string;
    [key: string]: string | undefined;
  };
  prices: ChariotPrice[];
}

export interface Products {
  unit: ChariotProduct | undefined;
  other: ChariotProduct[];
  recommended: ChariotProduct | undefined;
}
