from typing import Any, List, Optional

def solve(products: List[str], searchWord: str) -> List[List[str]]:
    srt = sorted(products)
    out = []
    for p in range(1, len(searchWord) + 1):
        prefix = searchWord[:p]
        row = []
        for s in srt:
            if len(row) < 3 and s.startswith(prefix):
                row.append(s)
        out.append(row)
    return out
