# Planted bug: longitude does not wrap around the antimeridian; an edge cell gets no east/west neighbour.
"""sd-110 Geohash neighbours: decode to a (column, row) cell, step in eight directions (longitude wraps, latitude does not), re-encode."""

BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz"
DIRS = [("n", 1, 0), ("ne", 1, 1), ("e", 0, 1), ("se", -1, 1), ("s", -1, 0), ("sw", -1, -1), ("w", 0, -1), ("nw", 1, -1)]


def solve(input):
    h = input["hash"]
    if len(h) == 0 or any(ch not in BASE32 for ch in h):
        raise ValueError("Not a geohash")
    bits = [(BASE32.index(ch) >> b) & 1 for ch in h for b in (4, 3, 2, 1, 0)]
    lon = lat = 0
    for i, b in enumerate(bits):
        if i % 2 == 0:
            lon = lon * 2 + b
        else:
            lat = lat * 2 + b
    lon_bits = (len(bits) + 1) // 2
    lat_bits = len(bits) // 2

    def encode(x, y):
        out = []
        for i in range(len(bits)):
            from_lon = i % 2 == 0
            pos = lon_bits - 1 - i // 2 if from_lon else lat_bits - 1 - (i - 1) // 2
            out.append(((x if from_lon else y) >> pos) & 1)
        s = ""
        for i in range(0, len(out), 5):
            v = 0
            for b in out[i : i + 5]:
                v = v * 2 + b
            s += BASE32[v]
        return s

    result = {}
    for name, dy, dx in DIRS:
        y = lat + dy
        x = lon + dx
        result[name] = None if x < 0 or x >= 2**lon_bits or y < 0 or y >= 2**lat_bits else encode(x, y)
    return result
