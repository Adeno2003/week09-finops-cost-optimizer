export const defaults = { traffic: 2000, requests: 15_000_000, users: 50_000 };
export const limits = { traffic: 10000, requests: 1_000_000_000, users: 10_000_000 };
export const levers = {
  rightsize: ['Right-size EC2', 'Move four app servers from t3.xlarge to t3.large.'],
  commitment: ['Model a Savings Plan', 'Apply a 25% scenario discount to steady EC2 spend.'],
  endpoint: ['Route S3 via a gateway endpoint', 'Bypass NAT for 75% of NAT traffic.'],
  lifecycle: ['Tier cold S3 objects', 'Move 60% of stored data to Standard-IA.'],
};

export function normalize(key, raw) {
  const value = Number(raw);
  return Number.isFinite(value) ? Math.max(0, Math.min(limits[key], Math.trunc(value))) : 0;
}

export function estimate(input = defaults, options = {}) {
  const { traffic, requests } = Object.fromEntries(
    Object.keys(defaults).map(key => [key, normalize(key, input[key] ?? defaults[key])])
  );
  const hours = 730;
  const natGB = traffic * 1.5;
  const coldGB = options.lifecycle ? 3000 : 0;
  const getMillions = requests * 2 / 15_000_000;
  const putMillions = requests * 0.5 / 15_000_000;
  const round = dollars => Math.round((dollars + Number.EPSILON) * 100);
  const rows = [
    ['EC2 app servers', 4 * hours * (options.rightsize ? 0.0835 : 0.1670) * (options.commitment ? 0.75 : 1)],
    ['EC2 gp3 boot disks', 4 * 30 * 0.08],
    ['RDS PostgreSQL Multi-AZ', hours * 0.356],
    ['RDS Multi-AZ gp3 storage', 500 * 0.23],
    ['Application Load Balancer', hours * 0.0225 + Math.max(traffic, 2 * hours * requests / 15_000_000) * 0.008],
    ['Public IPv4 addresses', 4 * hours * 0.005],
    ['NAT Gateway hours', 2 * hours * 0.045],
    ['NAT data processing', natGB * (options.endpoint ? 0.25 : 1) * 0.045],
    ['Internet data transfer out', Math.max(0, traffic - 100) * 0.09],
    ['Cross-AZ app traffic', traffic * 0.2 * 2 * 0.01],
    ['S3 Standard storage', (5000 - coldGB) * 0.023],
    ['S3 Standard-IA storage', coldGB * 0.0125],
    ['S3 Standard PUT requests', putMillions * 5],
    ['S3 GET requests', getMillions * (options.lifecycle ? 0.95 * 0.4 + 0.05 * 1 : 0.4)],
    ['S3 Standard-IA retrieval', options.lifecycle ? traffic * 0.05 * 0.01 : 0],
    ['S3 lifecycle transitions', options.lifecycle ? 500_000 / 1000 * 0.01 : 0],
  ].map(([name, dollars]) => [name, round(dollars)]);
  return { rows, total: rows.reduce((sum, [, cents]) => sum + cents, 0) };
}
