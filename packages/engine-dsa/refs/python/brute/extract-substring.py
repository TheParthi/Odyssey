def solve(str: str, pos: int, len: int) -> str:
    out = ""
    i = 0
    for c in str:
        if pos <= i < pos + len:
            out += c
        i += 1
    return out
