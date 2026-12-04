// Interpret each finite number as its shortest round-trip decimal.
function decimal(value: number) {
  const [significand, exponent = '0'] = String(value).split('e');
  const [whole, fraction = ''] = significand.split('.');
  return { coefficient: BigInt(whole + fraction), power: Number(exponent) - fraction.length };
}

function divide(a: ReturnType<typeof decimal>, b: ReturnType<typeof decimal>) {
  const power = a.power - b.power;
  return power < 0
    ? [a.coefficient, b.coefficient * 10n ** BigInt(-power)]
    : [a.coefficient * 10n ** BigInt(power), b.coefficient];
}

export function isLotMultiple(quantity: number, increment: number): boolean {
  if (!Number.isFinite(quantity) || !Number.isFinite(increment) || quantity < 0 || increment <= 0) return false;
  const [a, b] = divide(decimal(quantity), decimal(increment));
  return a % b === 0n;
}

// Floor budget / (unit cost × increment) using decimal integers.
export function affordableLots(budget: number, unitCost: number, increment: number): number {
  if (![budget, unitCost, increment].every(Number.isFinite) || budget < 0 || unitCost <= 0 || increment <= 0) {
    throw new RangeError('Sizing requires a finite budget, positive cost and positive lot increment.');
  }
  const lot = decimal(increment);
  const cost = decimal(unitCost);
  const [a, b] = divide(decimal(budget), {
    coefficient: lot.coefficient * cost.coefficient, power: lot.power + cost.power,
  });
  const count = a / b;
  if (count > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError('Too many lots to size at this precision. Increase the lot increment.');
  const quantity = Number(`${count * lot.coefficient}e${lot.power}`);
  if (!Number.isFinite(quantity)) throw new RangeError('Position size exceeds the supported numeric range.');
  const [q, inc] = divide(decimal(quantity), lot);
  if (q % inc !== 0n || q / inc !== count) throw new RangeError('Position size cannot be represented at this lot precision.');
  return quantity;
}
