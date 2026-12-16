# Planted bug: inherited roles are ignored; only a role's own permissions count.
"""sd-148 Effective RBAC permissions: OR the role masks (with inheritance), clear the user's denies, then check the request."""

PERMS = {"READ": 1, "WRITE": 2, "DELETE": 4, "ADMIN": 8}


def _mask_of(perms):
    m = 0
    for p in perms:
        if p not in PERMS:
            raise ValueError(f"Unknown permission {p}")
        m |= PERMS[p]
    return m


def solve(input):
    roles = input["roles"]
    done = {}

    def resolve(role, path):
        if role in path:
            raise ValueError("Role inheritance cycle: " + " → ".join([*path, role]))
        if role in done:
            return done[role]
        r = roles.get(role)
        if r is None:
            raise ValueError(f"Unknown role {role}")
        m = _mask_of(r["perms"])
        for parent in r["inherits"]:
            resolve(parent, [*path, role])
        done[role] = m
        return m

    granted = 0
    for role in input["user"]["roles"]:
        granted |= resolve(role, [])
    mask = granted & ~_mask_of(input["user"]["deny"])
    needed = _mask_of(input["request"])
    names = [p for p, bit in PERMS.items() if mask & bit]
    return {"mask": mask, "names": names, "allowed": (mask & needed) == needed}
