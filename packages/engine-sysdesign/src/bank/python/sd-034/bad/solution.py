# Planted bug: after reuse is detected, the newest token in the family is still accepted (revocation not enforced).
"""sd-034 Refresh token rotation: each token works once; presenting a used one revokes the whole family."""


def solve(input):
    if input["initial"] == "":
        raise ValueError("initial token must not be empty")
    used = {input["initial"]: False}
    revoked = False
    counter = 2
    results = []
    for t in input["presented"]:
        if t not in used:
            r = "rejected"
        elif used[t]:
            revoked = True
            r = "reuse-detected"
        else:
            used[t] = True
            fresh = f"r{counter}"
            counter += 1
            used[fresh] = False
            r = f"issued:{fresh}"
        results.append(r)
    return {"results": results, "familyRevoked": revoked}
