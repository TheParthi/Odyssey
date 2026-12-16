# Planted bug: a crashed coordinator is treated as an abort instead of leaving yes-voters blocked.
"""sd-093 Two-phase commit: commit only if everyone votes yes; a crashed coordinator leaves yes-voters blocked."""


def solve(input):
    votes = input["votes"]
    if len(votes) == 0:
        raise ValueError("A transaction needs at least one participant")
    yes = [v["participant"] for v in votes if v["vote"] == "yes"]
    if input["coordinatorCrashed"]:
        return {"decision": "abort", "blocked": []}
    return {"decision": "commit" if len(yes) == len(votes) else "abort", "blocked": []}
