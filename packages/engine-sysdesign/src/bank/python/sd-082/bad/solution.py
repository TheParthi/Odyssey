# Planted bug: a receive takes the larger clock but forgets to tick (+1).
"""sd-082 Lamport clocks: tick on local and send, max(own, stamp) + 1 on receive."""


def solve(input):
    clock = {}
    sent = {}
    stamps = []
    for e in input["events"]:
        proc = e["proc"]
        c = clock.get(proc, 0)
        if e["type"] == "recv":
            ts = sent.get(e["msg"])
            if ts is None:
                raise ValueError(f"{proc} receives {e['msg']}, which was never sent")
            t = max(c, ts)
        else:
            t = c + 1
            if e["type"] == "send":
                if e["msg"] in sent:
                    raise ValueError(f"Message {e['msg']} is sent twice")
                sent[e["msg"]] = t
        clock[proc] = t
        stamps.append(t)
    return {"stamps": stamps, "clocks": {k: clock[k] for k in sorted(clock)}}
