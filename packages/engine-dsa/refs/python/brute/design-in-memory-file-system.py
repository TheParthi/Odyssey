from typing import Any, List, Optional

class Solution:
    def __init__(self):
        self.dirs = {'/': True}
        self.files = {}

    def mkdir(self, a1: str) -> None:
        parts = a1.split('/')
        for k in range(2, len(parts) + 1):
            self.dirs['/'.join(parts[:k])] = True

    def add(self, a1: str, a2: str) -> None:
        self.files[a1] = self.files.get(a1, '') + a2

    def ls(self, a1: str) -> List[str]:
        if a1 in self.files:
            return [a1[a1.rfind('/') + 1:]]
        prefix = '/' if a1 == '/' else a1 + '/'
        names = []
        for p in list(self.dirs) + list(self.files):
            if len(p) > len(prefix) and p.startswith(prefix) and '/' not in p[len(prefix):]:
                names.append(p[len(prefix):])
        return sorted(names)

    def read(self, a1: str) -> str:
        return self.files.get(a1)
