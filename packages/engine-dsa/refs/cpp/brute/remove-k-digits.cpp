string solve(string& num, int k) {
    int n = num.size();
    bool has = false;
    string best;
    for (int mask = 0; mask < (1 << n); mask++) {
        if (__builtin_popcount(mask) != n - k) continue;
        string kept;
        for (int i = 0; i < n; i++) if (mask & (1 << i)) kept += num[i];
        if (!has || kept < best) { best = kept; has = true; }
    }
    size_t z = 0;
    while (z < best.size() && best[z] == '0') z++;
    string trimmed = best.substr(z);
    return trimmed.empty() ? "0" : trimmed;
}
