// What a booking costs, in whole dong. Every step works on whole numbers, so no
// amount is ever off by a fraction.

const ROUNDING_STEP = 1000;

// 30% of the price, rounded to the nearest 1.000đ. Exactly half a step rounds up.
function computeDeposit(price) {
  // Ten times the deposit before rounding, plus half a step.
  const scaled = price * 3 + ROUNDING_STEP * 5;
  return (scaled - (scaled % (ROUNDING_STEP * 10))) / 10;
}

// packagePrice is the price per person when there is a groupSize, and the price
// of the whole package when groupSize is null. Each extra counts once.
export function priceBooking({ packagePrice, groupSize, extraPrices }) {
  const price = extraPrices.reduce((sum, extraPrice) => sum + extraPrice, packagePrice * (groupSize ?? 1));
  const deposit = computeDeposit(price);
  return { price, deposit, remainder: price - deposit };
}
