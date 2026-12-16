from typing import Any, List, Optional

def solve(line: str) -> str:
    stream = line + "\n"
    out = ""
    i = 0
    while stream[i] != "\n":
        out += stream[i]
        i += 1
    return out + "\n"
