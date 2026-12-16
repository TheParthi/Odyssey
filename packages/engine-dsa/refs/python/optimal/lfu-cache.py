from typing import Any, List, Optional


class FEntry:
    __slots__ = ('key', 'value', 'cnt')

    def __init__(self, key, value):
        self.key = key
        self.value = value
        self.cnt = 1


def solve(cap: int, ops: List[Op]) -> List[Optional[int]]:
    nodes = {}
    buckets = {}
    min_freq = 0

    def touch(node):
        nonlocal min_freq
        old = buckets[node.cnt]
        del old[node.key]
        if not old:
            del buckets[node.cnt]
            if min_freq == node.cnt:
                min_freq += 1
        node.cnt += 1
        buckets.setdefault(node.cnt, {})[node.key] = node

    out = []
    for op in ops:
        node = nodes.get(op.key)
        if op.name == 'get':
            if node is None:
                out.append(-1)
                continue
            touch(node)
            out.append(node.value)
        else:
            if node is not None:
                node.value = op.value
                touch(node)
            else:
                if len(nodes) == cap:
                    low = buckets[min_freq]
                    oldest = next(iter(low))
                    del low[oldest]
                    if not low:
                        del buckets[min_freq]
                    del nodes[oldest]
                fresh = FEntry(op.key, op.value)
                nodes[op.key] = fresh
                buckets.setdefault(1, {})[op.key] = fresh
                min_freq = 1
            out.append(None)
    return out
