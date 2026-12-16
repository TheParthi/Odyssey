from typing import List


def solve(events: List[Event]) -> str:
    refs = {}
    ever = set()
    destroyed = []
    errors = 0
    for e in events:
        r = refs.get(e.name)
        if e.act == 'new':
            if e.name in ever:
                errors += 1
            else:
                ever.add(e.name)
                refs[e.name] = 1
        elif r is None:
            errors += 1
        elif e.act == 'share':
            refs[e.name] = r + 1
        elif r == 1:
            del refs[e.name]
            destroyed.append(e.name)
        else:
            refs[e.name] = r - 1
    return f"destroyed: {', '.join(destroyed) or 'none'}; leaked: {', '.join(refs) or 'none'}; errors: {errors}"
