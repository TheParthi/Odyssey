int solve(string& s) {
    int best = 0;
    int n = s.size();
    for (int i = 0; i < n; i++) {
        for (int j = i + 2; j <= n; j++) {
            for (int d = i; d < j; d++) {
                string t = s.substr(i, d - i) + s.substr(d + 1, j - d - 1);
                string rev(t.rbegin(), t.rend());
                if (t == rev && j - i > best) best = j - i;
            }
        }
    }
    return best;
}
