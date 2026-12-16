int solve(string& s) {
    int n = s.size();
    int best = 0;
    for (int l = 0; l < n; l++) {
        int x = 0;
        for (int r = l; r < n; r++) {
            x ^= s[r] - '0';
            if (x == 1 && r - l + 1 > best) best = r - l + 1;
        }
    }
    return best;
}
