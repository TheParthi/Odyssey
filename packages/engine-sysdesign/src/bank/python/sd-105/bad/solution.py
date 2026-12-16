# Planted bug: latitude bits come first instead of longitude bits.
"""sd-105 Geohash encode: alternate longitude and latitude bisection bits, five bits per base-32 character."""

BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz"


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    lat, lon, precision = input["lat"], input["lon"], input["precision"]
    if not -90 <= lat <= 90 or not -180 <= lon <= 180:
        raise ValueError("Latitude must be in [-90, 90] and longitude in [-180, 180]")
    if not _is_whole(precision) or precision < 1 or precision > 12:
        raise ValueError("precision must be 1 … 12")
    lat_r = [-90.0, 90.0]
    lon_r = [-180.0, 180.0]
    hash_ = ""
    bits = count = 0
    even_bit = False
    while len(hash_) < precision:
        rng = lon_r if even_bit else lat_r
        v = lon if even_bit else lat
        mid = (rng[0] + rng[1]) / 2
        if v >= mid:
            bits = bits * 2 + 1
            rng[0] = mid
        else:
            bits = bits * 2
            rng[1] = mid
        even_bit = not even_bit
        count += 1
        if count == 5:
            hash_ += BASE32[bits]
            bits = count = 0
    return hash_
