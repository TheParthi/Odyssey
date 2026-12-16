# Planted bug: the checkpoint jumps to the highest ack, skipping gaps.
"""sd-098 Outbox checkpoint: advance only over a contiguous run of acks; acks above a gap are held."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    cp = input["checkpoint"]
    if not _is_whole(cp) or cp < 0:
        raise ValueError("checkpoint must be a whole number ≥ 0")
    cp = int(cp)
    above = set()
    after_each = []
    for a in input["acks"]:
        if not _is_whole(a) or a < 1:
            raise ValueError("Sequence numbers start at 1")
        a = int(a)
        if a > cp:
            above.add(a)
            cp = a
            above = {x for x in above if x > cp}
        after_each.append(cp)
    return {"afterEach": after_each, "final": cp, "pending": sorted(above)}
