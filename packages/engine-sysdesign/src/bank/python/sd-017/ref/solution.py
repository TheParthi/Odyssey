"""sd-017 Drain backends: round robin over non-draining backends; a draining backend is removable once idle."""
import math


def solve(input):
    backends = input["backends"]
    if len(set(backends)) != len(backends):
        raise ValueError("Backend names must be unique")
    in_flight = {b: set() for b in backends}
    draining = set()
    assignments, refused, removable_at = {}, [], {}
    cursor = 0
    last = -math.inf
    for e in input["events"]:
        if e["t"] < last:
            raise ValueError("Events must be in time order")
        last = e["t"]
        if e["type"] == "drain":
            backend = e["backend"]
            if backend not in in_flight:
                raise ValueError(f"Unknown backend {backend}")
            draining.add(backend)
            if not in_flight[backend]:
                removable_at[backend] = e["t"]
        elif e["type"] == "start":
            request = e["request"]
            if request in assignments or request in refused:
                raise ValueError(f"Request {request} started twice")
            active = [b for b in backends if b not in draining]
            if not active:
                refused.append(request)
                continue
            backend = active[cursor % len(active)]
            cursor += 1
            assignments[request] = backend
            in_flight[backend].add(request)
        else:
            request = e["request"]
            backend = assignments.get(request)
            if backend is None:
                raise ValueError(f"Request {request} ended without starting")
            in_flight[backend].discard(request)
            if backend in draining and not in_flight[backend] and backend not in removable_at:
                removable_at[backend] = e["t"]
    return {"assignments": assignments, "refused": refused, "removableAt": removable_at}
