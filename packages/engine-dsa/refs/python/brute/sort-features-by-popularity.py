from typing import Any, List, Optional


def solve(features: List[str], responses: List[str]) -> List[str]:
    count = []
    for feature in features:
        c = 0
        for r in responses:
            if feature in r.split(' '):
                c += 1
        count.append(c)
    order = sorted(range(len(features)), key=lambda i: (-count[i], i))
    return [features[i] for i in order]
