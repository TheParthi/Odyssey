# Planted bug: a timeout while prepared aborts, as in two-phase commit.
"""sd-095 Three-phase commit participant: a timeout after preCommit commits, any earlier timeout aborts."""


def solve(input):
    s = "init"
    history = [s]
    for m in input["messages"]:
        if s in ("committed", "aborted"):
            continue
        if m == "abort":
            nxt = "aborted"
        elif m == "timeout":
            nxt = "aborted"
        elif s == "init" and m == "canCommit":
            nxt = "waiting" if input["vote"] == "yes" else "aborted"
        elif s == "waiting" and m == "preCommit":
            nxt = "prepared"
        elif s == "prepared" and m == "doCommit":
            nxt = "committed"
        else:
            raise ValueError(f"Unexpected {m} in state {s}")
        s = nxt
        history.append(s)
    return {"final": s, "history": history}
