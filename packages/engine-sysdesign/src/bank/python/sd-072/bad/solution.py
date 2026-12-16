# Planted bug: the third replica goes on the writer's rack instead of the second replica's rack.
"""sd-072 Rack-aware replica placement (HDFS style): writer, then another rack, then that rack again, then any."""


def solve(input):
    nodes, writer, replicas = input["nodes"], input["writer"], input["replicas"]
    by_name = {}
    for n in nodes:
        by_name.setdefault(n["name"], n)
    if len(by_name) != len(nodes):
        raise ValueError("Node names must be unique")
    first = by_name.get(writer)
    if first is None:
        raise ValueError(f"Writer {writer} is not a known node")
    if isinstance(replicas, bool) or replicas != int(replicas) or replicas < 1 or replicas > len(nodes):
        raise ValueError(f"replicas must be between 1 and {len(nodes)}")
    chosen = [first]
    used = {first["name"]}

    def take(pred):
        if len(chosen) >= replicas:
            return
        n = next((x for x in nodes if x["name"] not in used and pred(x)), None)
        if n is not None:
            chosen.append(n)
            used.add(n["name"])

    take(lambda n: n["rack"] != first["rack"])
    if len(chosen) > 1:
        second = first
        take(lambda n: n["rack"] == second["rack"])
    while len(chosen) < replicas:
        before = len(chosen)
        take(lambda n: True)
        if len(chosen) == before:
            break
    return {"placement": [c["name"] for c in chosen], "racksUsed": len({c["rack"] for c in chosen})}
