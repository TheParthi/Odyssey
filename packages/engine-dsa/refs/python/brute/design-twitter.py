from typing import Any, List, Optional

def solve(ops: List[Op]) -> List[List[int]]:
    posts = []
    follows = {}
    feeds = []
    for o in ops:
        a, b = o.a1, o.a2
        follows.setdefault(a, set())
        if o.op == 'post':
            posts.append((a, b, len(posts)))
        elif o.op == 'follow':
            follows[a].add(b)
        elif o.op == 'unfollow':
            follows[a].discard(b)
        else:
            mine = [p for p in posts if p[0] == a or p[0] in follows[a]]
            mine.sort(key=lambda p: -p[2])
            feeds.append([p[1] for p in mine[:10]])
    return feeds
