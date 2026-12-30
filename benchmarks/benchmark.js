// k6 run -e WORKLOAD=A benchmarks/benchmark.js
import http from 'k6/http';
import exec from 'k6/execution';
import { randomSeed } from 'k6';
import { SharedArray } from 'k6/data';

const workload = __ENV.WORKLOAD || 'A';
if (!['A', 'B', 'C'].includes(workload)) throw new Error('Use WORKLOAD=A, B or C');

const { warmupSeconds, stepSeconds, rates } = JSON.parse(open('./schedule.json'));
const steps = Number(__ENV.STEPS || rates.length);

if (!Number.isInteger(steps) || steps < 1 || steps > rates.length) {
  throw new Error(`STEPS must be between 1 and ${rates.length}`);
}

// Generate once before load starts. B and C consume the same seeded sequence.
const prefixes = workload === 'A' ? null : new SharedArray('prefixes', () => {
  const words = open('../data/words_alpha.txt').split(/\r?\n/).filter(Boolean);
  const requests = warmupSeconds * rates[0] +
    stepSeconds * rates.slice(0, steps).reduce((sum, rate) => sum + rate, 0);
  randomSeed(42);
  return Array.from({ length: requests }, () => {
    const word = words[Math.floor(Math.random() * words.length)];
    const length = 1 + Math.floor(Math.random() * word.length);
    return word.slice(0, length);
  });
});

// Zero-duration transitions keep the arrival rate constant within each step.
const stages = [{ target: rates[0], duration: `${warmupSeconds}s` }];
for (const target of rates.slice(0, steps)) {
  stages.push({ target, duration: '0s' }, { target, duration: `${stepSeconds}s` });
}

export const options = {
  scenarios: {
    load: {
      executor: 'ramping-arrival-rate',
      startRate: rates[0],
      timeUnit: '1s',
      stages,
      preAllocatedVUs: 100,
      maxVUs: 500,
      gracefulStop: '6s',
    },
  },
  discardResponseBodies: true,
  summaryTrendStats: ['med', 'p(95)', 'p(99)', 'p(99.9)'],
};

export default function () {
  const i = exec.scenario.iterationInTest;
  const filtered = workload === 'C' || (workload === 'B' && i % 2 === 1);
  const index = workload === 'B' ? Math.floor(i / 2) : i;
  const query = filtered ? `?prefix=${prefixes[index]}` : '';
  const elapsed = (Date.now() - exec.scenario.startTime) / 1000;
  const step = Math.floor((elapsed - warmupSeconds) / stepSeconds);
  const phase = step < 0 ? 'warmup' : String(rates[Math.min(step, steps - 1)]);
  http.get(`http://127.0.0.1:8000/random${query}`, {
    timeout: '5s',
    tags: { workload, phase, name: filtered ? 'prefix' : 'random' },
  });
}
