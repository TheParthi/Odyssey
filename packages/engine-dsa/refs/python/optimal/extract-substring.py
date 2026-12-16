def solve(str: str, pos: int, len: int) -> str:
    out = []
    for i in range(pos, pos + len):
        out.append(str[i])
    return "".join(out)
