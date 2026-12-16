# Planted bug: ELECTION messages are counted only to live nodes, not to every higher node.
"""sd-078 Bully election: each starter messages every higher node; live ones answer OK and start their own."""


def solve(input):
    nodes = sorted(set(input["nodes"]))
    if len(nodes) != len(input["nodes"]):
        raise ValueError("Node ids must be unique")
    alive = set(input["alive"])
    for a in alive:
        if a not in nodes:
            raise ValueError(f"Alive node {a} is not in the cluster")
    initiator = input["initiator"]
    if initiator not in alive:
        raise ValueError("The initiator must be alive")
    election = ok = 0
    leader = initiator
    started = set()
    pending = [initiator]
    while pending:
        pending.sort()
        s = pending.pop(0)
        if s in started:
            continue
        started.add(s)
        higher = [n for n in nodes if n > s]
        answering = [n for n in higher if n in alive]
        election += len(answering)
        ok += len(answering)
        if not answering:
            leader = s
        pending.extend(n for n in answering if n not in started)
    return {"leader": leader, "electionMessages": election, "okMessages": ok, "coordinatorMessages": len(alive) - 1}
