def solve(num: str) -> str:
    h = format(int(num), "X")
    out = ""
    for c in h:
        if c == "0":
            out += "O"
        elif c == "1":
            out += "I"
        elif "A" <= c <= "F":
            out += c
        else:
            return "ERROR"
    return out
