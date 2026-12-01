type Decimal = { integer: bigint; fraction: string };
type Ratio = { numerator: bigint; denominator: bigint };

const operatorPrecedence = new Map([
  ["+", 1],
  ["-", 1],
  ["*", 2],
  ["/", 2],
]);

function applyOperator(left: Ratio, operator: string, right: Ratio): Ratio | undefined {
  const { numerator: a, denominator: b } = left;
  const { numerator: c, denominator: d } = right;
  switch (operator) {
    case "+":
      return { numerator: a * d + b * c, denominator: b * d };
    case "-":
      return { numerator: a * d - b * c, denominator: b * d };
    case "*":
      return { numerator: a * c, denominator: b * d };
    case "/":
      if (c !== 0n) return { numerator: a * d, denominator: b * c };
  }
}

function toDecimal({ numerator, denominator }: Ratio): Decimal | undefined {
  if (denominator < 0n) {
    numerator = -numerator;
    denominator = -denominator;
  }
  if (numerator < 0n) return;

  // Reduce the ratio to distinguish terminating from repeating decimals.
  let a = numerator;
  let b = denominator;
  while (b !== 0n) [a, b] = [b, a % b];
  let divisor = denominator / a;
  let twos = 0;
  let fives = 0;
  while (divisor % 2n === 0n) {
    divisor /= 2n;
    twos++;
  }
  while (divisor % 5n === 0n) {
    divisor /= 5n;
    fives++;
  }

  // Round only the final result when it has a repeating decimal expansion.
  const places = divisor === 1n ? Math.max(twos, fives) : 12;
  if (places >= 256) return;
  const scale = 10n ** BigInt(places);
  const scaled = numerator * scale;
  const rounded = (scaled + denominator / 2n) / denominator;
  return {
    integer: rounded / scale,
    fraction:
      places === 0
        ? ""
        : String(rounded % scale)
            .padStart(places, "0")
            .replace(/0+$/, ""),
  };
}

export function evaluatePriceExpression(
  source: string,
  readAmount: (token: string) => Decimal | undefined,
): Decimal | undefined {
  const tokens = source
    .replaceAll("−", "-")
    .replaceAll("×", "*")
    .replaceAll("÷", "/")
    .split(/([+*/()-])/u)
    .map((token) => token.trim())
    .filter(Boolean);
  if (tokens.length < 2 || tokens.length > 127) return;
  let cursor = 0;

  function readOperand(): Ratio | undefined {
    const sign = tokens[cursor] === "-" ? -1n : 1n;
    if (tokens[cursor] === "+" || tokens[cursor] === "-") cursor++;
    const token = tokens[cursor++];
    if (token === "(") {
      const value = readExpression(1);
      if (!value || tokens[cursor++] !== ")") return;
      return { numerator: sign * value.numerator, denominator: value.denominator };
    }
    if (!token || token === ")" || operatorPrecedence.has(token)) return;
    const amount = readAmount(token);
    if (!amount) return;
    const denominator = 10n ** BigInt(amount.fraction.length);
    return {
      numerator: sign * (amount.integer * denominator + BigInt(amount.fraction || "0")),
      denominator,
    };
  }

  function readExpression(minimumPrecedence: number): Ratio | undefined {
    let left = readOperand();
    while (left) {
      const operator = tokens[cursor];
      const precedence = operatorPrecedence.get(operator ?? "") ?? 0;
      if (precedence < minimumPrecedence) break;
      cursor++;
      const right = readExpression(precedence + 1);
      if (!right) return;
      left = applyOperator(left, operator!, right);
    }
    return left;
  }

  const value = readExpression(1);
  if (value && cursor === tokens.length) return toDecimal(value);
}
