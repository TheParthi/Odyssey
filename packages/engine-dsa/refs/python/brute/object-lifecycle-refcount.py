from typing import Any, List, Optional

def solve(events: List[Event]) -> str:
    objects = []
    destroyed = []
    errors = 0
    for e in events:
        obj = next((o for o in objects if o['name'] == e.name), None)
        if e.act == 'new':
            if obj is not None:
                errors += 1
                continue
            objects.append({'name': e.name, 'refs': 1, 'alive': True})
            continue
        if obj is None or not obj['alive']:
            errors += 1
            continue
        obj['refs'] += 1 if e.act == 'share' else -1
        if obj['refs'] == 0:
            obj['alive'] = False
            destroyed.append(e.name)
    leaked = [o['name'] for o in objects if o['alive']]
    return 'destroyed: ' + (', '.join(destroyed) or 'none') + '; leaked: ' + (', '.join(leaked) or 'none') + '; errors: ' + str(errors)
