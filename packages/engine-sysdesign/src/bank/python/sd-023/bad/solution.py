# Planted bug: the leeway is applied the wrong way round for exp (now >= exp - leeway).
"""sd-023 JWT time claims: exp, nbf and iat checked against now with a symmetric leeway."""


def solve(input):
    skew = input["leewaySeconds"]
    if not skew >= 0:
        raise ValueError("leewaySeconds must not be negative")
    now, exp, nbf, iat = input["now"], input.get("exp"), input.get("nbf"), input.get("iat")
    for name, v in (("now", now), ("exp", exp), ("nbf", nbf), ("iat", iat)):
        if v is not None and v != int(v):
            raise ValueError(f"{name} must be a whole number of seconds")
    problems = []
    if exp is None:
        if input["requireExp"]:
            problems.append("missing-exp")
    elif now >= exp - skew:
        problems.append("expired")
    if nbf is not None and now < nbf - skew:
        problems.append("not-yet-valid")
    if iat is not None and iat > now + skew:
        problems.append("issued-in-future")
    return {"valid": not problems, "problems": problems}
