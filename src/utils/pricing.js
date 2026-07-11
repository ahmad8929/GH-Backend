const round2 = (n) => Math.round(n * 100) / 100;

// Resolves the per-unit price for a listing at a given quantity.
// Bulk listings may carry `priceTiers` [{ minQty, unitPrice }]; the highest
// tier whose minQty <= quantity wins. Anything else falls back to `price`.
const unitPriceFor = (listing, quantity) => {
  const base = Number(listing.price || 0);
  const tiers = Array.isArray(listing.priceTiers) ? listing.priceTiers : null;
  if (!tiers || !tiers.length) return base;

  let best = base;
  let bestMin = 0;
  for (const tier of tiers) {
    const minQty = Number(tier.minQty || 0);
    if (quantity >= minQty && minQty >= bestMin) {
      best = Number(tier.unitPrice);
      bestMin = minQty;
    }
  }
  return best;
};

const lineTotalFor = (listing, quantity) =>
  round2(unitPriceFor(listing, quantity) * quantity);

module.exports = { round2, unitPriceFor, lineTotalFor };
