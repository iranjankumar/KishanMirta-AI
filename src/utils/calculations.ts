export interface NetRealisationInput {
  quantity: number;
  pricePerKg: number;
  transportationCost: number;
  otherCosts: number;
}

export function calculateNetRealisation(input: NetRealisationInput) {
  const quantity = Math.max(0, input.quantity || 0);
  const grossValue = quantity * Math.max(0, input.pricePerKg || 0);
  const netRealisation = grossValue - Math.max(0, input.transportationCost || 0) - Math.max(0, input.otherCosts || 0);
  return {
    grossValue,
    netRealisation,
    effectiveNetPrice: quantity > 0 ? netRealisation / quantity : 0,
  };
}

export const formatCurrency = (value: number, decimals = 0) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: decimals }).format(value);