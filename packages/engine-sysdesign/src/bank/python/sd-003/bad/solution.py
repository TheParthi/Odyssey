# Planted bug: the slowest allowed repair is reported in hours, not converted to minutes.
"""sd-003 Recovery targets: availability = MTBF / (MTBF + MTTR), and what MTTR or MTBF a target needs."""


def solve(input):
    mtbf = input["mtbfHours"]
    mttr = input["currentMttrHours"]
    target = input["targetAvailability"]
    if not mtbf > 0 or not mttr >= 0:
        raise ValueError("MTBF must be positive and MTTR not negative")
    if not 0 < target < 1:
        raise ValueError("Target availability must be strictly between 0 and 1")
    current = mtbf / (mtbf + mttr)
    max_mttr_hours = (mtbf * (1 - target)) / target
    required_mtbf_hours = (mttr * target) / (1 - target)
    return {
        "currentAvailability": current,
        "meetsTarget": current >= target,
        "maxMttrMinutes": max_mttr_hours,
        "requiredMtbfHours": required_mtbf_hours,
    }
