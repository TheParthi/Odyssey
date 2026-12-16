from typing import List


class Solution:
    def __init__(self):
        self.kids = [{}]
        self.content = [None]

    def _walk(self, path):
        node = 0
        for name in path.split('/'):
            if not name:
                continue
            if name not in self.kids[node]:
                self.kids[node][name] = len(self.kids)
                self.kids.append({})
                self.content.append(None)
            node = self.kids[node][name]
        return node

    def mkdir(self, a1: str) -> None:
        self._walk(a1)

    def add(self, a1: str, a2: str) -> None:
        node = self._walk(a1)
        if self.content[node] is None:
            self.content[node] = ''
        self.content[node] += a2

    def ls(self, a1: str) -> List[str]:
        node = self._walk(a1)
        if self.content[node] is not None:
            return [a1[a1.rfind('/') + 1:]]
        return sorted(self.kids[node].keys())

    def read(self, a1: str) -> str:
        return self.content[self._walk(a1)]
