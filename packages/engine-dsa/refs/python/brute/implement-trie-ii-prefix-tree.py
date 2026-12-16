from typing import Any, List, Optional

def solve(ops: List[List[str]]) -> List[Optional[int]]:
    words = []
    out = []
    for op, w in ops:
        if op == 'insert':
            words.append(w)
            out.append(None)
        elif op == 'erase':
            words.remove(w)
            out.append(None)
        else:
            cnt = 0
            for t in words:
                if op == 'countWordsEqualTo' and t == w:
                    cnt += 1
                elif op == 'countWordsStartingWith' and t.startswith(w):
                    cnt += 1
            out.append(cnt)
    return out
