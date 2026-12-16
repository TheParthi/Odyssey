# Planted bug: the carry out of bit 15 is dropped instead of added back in.
"""sd-011 Internet checksum: big-endian 16-bit words, end-around carry, ones' complement."""


def solve(input):
    data = input["bytes"]
    for b in data:
        if isinstance(b, bool) or not isinstance(b, (int, float)) or b != int(b) or not 0 <= b <= 255:
            raise ValueError("Every byte must be a whole number from 0 to 255")
    data = [int(b) for b in data]
    total = 0
    for i in range(0, len(data), 2):
        word = (data[i] << 8) | (data[i + 1] if i + 1 < len(data) else 0)
        total += word
        total = total & 0xFFFF
    checksum = ~total & 0xFFFF
    return {"checksum": checksum, "hex": f"{checksum:04x}"}
