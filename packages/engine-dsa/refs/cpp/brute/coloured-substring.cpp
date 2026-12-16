int solve(int k, string& s) {
    const string pattern = "RGB";
    int best = k;
    for (int i = 0; i + k <= (int)s.size(); i++)
        for (int shift = 0; shift < 3; shift++) {
            int changes = 0;
            for (int j = 0; j < k; j++) if (s[i + j] != pattern[(shift + j) % 3]) changes++;
            best = min(best, changes);
        }
    return best;
}
