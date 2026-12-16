static bool smallestMFB(int rest, string& out) {
    if (rest == 1) { out = ""; return true; }
    bool found = false;
    string best;
    for (int d = 2; d <= 9; d++) {
        if (rest % d != 0) continue;
        string tail;
        if (!smallestMFB(rest / d, tail)) continue;
        string cand = to_string(d) + tail;
        if (!found || cand.size() < best.size() || (cand.size() == best.size() && cand < best)) { best = cand; found = true; }
    }
    out = best;
    return found;
}

int solve(int num) {
    if (num < 10) return num;
    string s;
    if (!smallestMFB(num, s)) return 0;
    if (s.size() > 10) return 0;
    long long x = stoll(s);
    return x > 2147483647LL ? 0 : (int)x;
}
