int solve(string& s) {
    int n = s.size(), best = 0;
    for (int mask = 0; mask < (1 << (n - 1)); mask++) {
        set<char> seen{s[0]};
        int pieces = 1;
        bool ok = true;
        for (int i = 1; i < n; i++) {
            if (((mask >> (i - 1)) & 1) == 0) continue;
            if (seen.count(s[i])) {
                ok = false;
                break;
            }
            seen.insert(s[i]);
            pieces++;
        }
        if (ok && pieces > best) best = pieces;
    }
    return best;
}
