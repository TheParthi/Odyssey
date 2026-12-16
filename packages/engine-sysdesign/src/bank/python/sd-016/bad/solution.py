# Planted bug: an overlapping segment is delivered whole, repeating bytes already delivered.
"""sd-016 TCP reassembly: deliver contiguous bytes from the ISN, buffer (merged) ranges beyond the gap."""


def solve(input):
    for s in input["segments"]:
        seq = s["seq"]
        if len(s["data"]) == 0 or isinstance(seq, bool) or seq != int(seq):
            raise ValueError("Segments need a whole sequence number and non-empty data")
    segs = sorted(input["segments"], key=lambda s: s["seq"])
    cursor = input["isn"]
    delivered = ""
    progress = True
    while progress:
        progress = False
        for s in segs:
            end = s["seq"] + len(s["data"])
            if s["seq"] <= cursor < end:
                delivered += s["data"]
                cursor = end
                progress = True
    buffered = []
    for s in segs:
        if s["seq"] <= cursor:
            continue
        a, b = s["seq"], s["seq"] + len(s["data"])
        if buffered and a <= buffered[-1][1]:
            buffered[-1][1] = max(buffered[-1][1], b)
        else:
            buffered.append([a, b])
    return {"delivered": delivered, "nextExpected": cursor, "buffered": buffered}
