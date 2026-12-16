from typing import Any, List, Optional

def solve(px: int, py: int, changeX: int, changeY: int) -> List[int]:
    p = {"x": px, "y": py}

    def moved(q, dx, dy):
        return {"x": q["x"] + dx, "y": q["y"] + dy}

    result = moved(p, changeX, changeY)
    p["x"] = result["x"]
    p["y"] = result["y"]
    return [p["x"], p["y"]]
