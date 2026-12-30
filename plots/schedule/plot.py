import json
from pathlib import Path

import matplotlib.pyplot as plt

here = Path(__file__).resolve().parent
schedule = json.loads((here.parent / "benchmarks/schedule.json").read_text())
warmup = schedule["warmupSeconds"]
duration = schedule["stepSeconds"]
rates = schedule["rates"]
edges = [warmup + i * duration for i in range(len(rates) + 1)]

fig, ax = plt.subplots(figsize=(9, 5), layout="constrained")
ax.stairs([rates[0], *rates], [0, *edges], baseline=None)
ax.axvline(warmup, color="gray", linestyle="--", linewidth=1, label="End of warm-up")
ax.set_yscale("log", base=2)
ax.set_yticks(rates, [f"{rate:,}" for rate in rates])
ax.set_xticks([0, *edges])
ax.set_xlim(0, edges[-1])
ax.set_xlabel("Elapsed time (s)")
ax.set_ylabel("Target requests per second (log₂ scale)")
ax.legend(frameon=False)
fig.savefig(here / "exponential.png", dpi=180)
