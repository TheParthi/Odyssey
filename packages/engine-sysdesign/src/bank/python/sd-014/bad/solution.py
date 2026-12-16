# Planted bug: the first matching route wins instead of the longest prefix.
"""sd-014 Longest-prefix match: each address goes to the most specific route that contains it."""
import re


def to_number(ip):
    parts = ip.split(".")
    if len(parts) != 4 or not all(re.fullmatch(r"[0-9]{1,3}", p) and int(p) <= 255 for p in parts):
        raise ValueError(f"Not an IPv4 address: {ip}")
    n = 0
    for p in parts:
        n = n * 256 + int(p)
    return n


def mask_of(length):
    return 0 if length == 0 else (0xFFFFFFFF << (32 - length)) & 0xFFFFFFFF


def solve(input):
    table = []
    for r in input["routes"]:
        parts = r["prefix"].split("/")
        len_text = parts[1].strip() if len(parts) > 1 else None
        length = -1
        if len_text is not None and re.fullmatch(r"[0-9]{0,3}", len_text):
            length = int(len_text) if len_text else 0
        if length < 0 or length > 32:
            raise ValueError(f"Bad prefix length in {r['prefix']}")
        network = to_number(parts[0])
        if network & mask_of(length) != network:
            raise ValueError(f"{r['prefix']} has host bits set; the network is {parts[0]} masked to /{length}")
        table.append({"prefix": r["prefix"], "nextHop": r["nextHop"], "network": network, "len": length, "mask": mask_of(length)})
    out = []
    for address in input["addresses"]:
        a = to_number(address)
        best = None
        for r in table:
            if a & r["mask"] == r["network"] and best is None:
                best = r
        out.append({"address": address, "route": best and best["prefix"], "nextHop": best and best["nextHop"]})
    return out
