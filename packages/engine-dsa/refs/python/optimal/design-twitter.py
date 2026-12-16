import heapq
from typing import Any, List, Optional

def solve(ops: List[Op]) -> List[List[int]]:
    tweets, follows, feeds = {}, {}, []
    time = 0
    for o in ops:
        a, b = o.a1, o.a2
        follows.setdefault(a, {})
        if o.op == 'post':
            tweets.setdefault(a, []).append((time, b))
            time += 1
        elif o.op == 'follow':
            follows[a][b] = True
        elif o.op == 'unfollow':
            follows[a].pop(b, None)
        else:
            heap, feed = [], []
            for u in [a, *follows[a]]:
                lst = tweets.get(u, [])
                if lst:
                    heapq.heappush(heap, (-lst[-1][0], u, len(lst) - 1))
            while heap and len(feed) < 10:
                _, u, k = heapq.heappop(heap)
                lst = tweets[u]
                feed.append(lst[k][1])
                if k > 0:
                    heapq.heappush(heap, (-lst[k - 1][0], u, k - 1))
            feeds.append(feed)
    return feeds
