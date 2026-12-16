# Planted bug: compensations run in the order the steps ran instead of in reverse.
"""sd-100 Saga compensation: undo the steps before the failed one in reverse order, skipping steps that cannot be undone."""

RANK = {"done": 0, "failed": 1, "not-run": 2}


def solve(input):
    steps = input["steps"]
    for prev, s in zip(steps, steps[1:]):
        if RANK[s["status"]] < RANK[prev["status"]] or (s["status"] == "failed" and prev["status"] == "failed"):
            raise ValueError(f"Step {s['name']} cannot be {s['status']} after a {prev['status']} step")
    failed_at = next((i for i, s in enumerate(steps) if s["status"] == "failed"), -1)
    if failed_at < 0:
        return {"outcome": "committed", "plan": []}
    plan = [steps[i]["compensate"] for i in range(failed_at) if steps[i]["compensate"] is not None]
    return {"outcome": "compensated", "plan": plan}
