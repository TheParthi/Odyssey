# Planted bug: reads ignore the session floor: any replica may serve them (no read-your-writes).
"""sd-071 Session-consistent replica reads: a read goes to the least-used replica caught up to the session's floor."""


def solve(input):
    replicas = input["replicas"]
    primary = 0
    applied = {r: 0 for r in replicas}
    reads = {r: 0 for r in replicas}
    floor = {}
    out = []
    for o in input["ops"]:
        if o["op"] == "write":
            primary += 1
            floor[o["session"]] = primary
            result = f"write@{primary}"
        elif o["op"] == "replicate":
            replica, lsn = o["replica"], o["lsn"]
            if replica not in applied:
                raise ValueError(f"Unknown replica {replica}")
            if lsn < applied[replica] or lsn > primary:
                raise ValueError(f"Replica {replica} cannot move to LSN {lsn}")
            applied[replica] = lsn
            result = f"{replica}@{lsn}"
        else:
            need = floor.get(o["session"], 0)
            ok = sorted((r for r in replicas), key=lambda r: (reads[r], r))
            if not ok:
                result = "primary"
                floor[o["session"]] = primary
            else:
                pick = ok[0]
                reads[pick] += 1
                floor[o["session"]] = max(need, applied[pick])
                result = pick
        out.append(result)
    return out
