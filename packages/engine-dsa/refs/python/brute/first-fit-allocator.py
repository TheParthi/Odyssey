from typing import Any, List, Optional

def solve(size: int, ops: List[Op]) -> str:
    mem = [-1] * size
    out = []
    for o in ops:
        n = o.n
        if o.kind == 'alloc':
            run = 0
            at = -1
            for i in range(size):
                run = run + 1 if mem[i] == -1 else 0
                if run == n:
                    at = i - n + 1
                    break
            if at == -1:
                out.append('null')
                continue
            for i in range(at, at + n):
                mem[i] = at
            out.append(str(at))
            continue
        if n < 0 or n >= size or mem[n] != n:
            out.append('invalid')
            continue
        i = n
        while i < size and mem[i] == n:
            mem[i] = -1
            i += 1
        out.append('ok')
    return '\n'.join(out)
