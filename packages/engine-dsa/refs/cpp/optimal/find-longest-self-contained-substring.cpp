int solve(string& s) {
    int first[256], last[256];
    for (int c = 0; c < 256; c++) first[c] = -1;
    int n = s.size(), best = -1;
    for (int i = 0; i < n; i++) { unsigned char c = s[i]; if (first[c] == -1) first[c] = i; last[c] = i; }
    for (int i = 0; i < n; i++) {
        if (first[(unsigned char)s[i]] != i) continue;
        int mx = last[(unsigned char)s[i]];
        for (int j = i; j < n; j++) {
            unsigned char c = s[j];
            if (first[c] < i) break;
            mx = max(mx, last[c]);
            if (mx == j && j - i + 1 < n) best = max(best, j - i + 1);
        }
    }
    return best;
}
