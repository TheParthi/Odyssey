from typing import Any, List, Optional

def solve(num: int) -> str:
    code = []
    for _ in range(num):
        k = len(code) - 1
        while k >= 0 and code[k] == 1:
            code[k] = 0
            k -= 1
        if k < 0:
            code.insert(0, 0)
        else:
            code[k] = 1
    return ''.join(map(str, code))
