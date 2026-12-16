from typing import List


def solve(ops: List[List[str]]) -> List[bool]:
    root = {"next": {}, "end": False}
    out = []
    for kind, word in ops:
        node, ok = root, True
        for ch in word:
            if ch not in node["next"]:
                if kind != "insert":
                    ok = False
                    break
                node["next"][ch] = {"next": {}, "end": False}
            node = node["next"][ch]
        if kind == "insert":
            node["end"] = True
        elif kind == "search":
            out.append(ok and node["end"])
        else:
            out.append(ok)
    return out
