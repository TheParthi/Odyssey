# Planted bug: the continuation bit is set on the last byte instead of the earlier ones.
"""sd-028 Protobuf varint: 7 bits per byte, lowest group first, top bit set when more bytes follow."""


def encode(value):
    if isinstance(value, bool) or value != int(value) or abs(value) > 2**53 - 1 or value < 0:
        raise ValueError(f"{value} is not an unsigned safe integer")
    rest = int(value)
    out = []
    while True:
        low7 = rest % 128
        rest //= 128
        out.append(low7 + 128 if rest == 0 else low7)
        if rest == 0:
            return out


def solve(input):
    return [" ".join(f"{b:02x}" for b in encode(v)) for v in input["values"]]
