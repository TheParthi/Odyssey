from typing import List


def solve(replacements: List[List[str]], text: str) -> str:
    value = {k: v for k, v in replacements}
    s = text
    at = s.find('%')
    while at != -1:
        key = s[at + 1]
        s = s[:at] + value[key] + s[at + 3:]
        at = s.find('%')
    return s
