int solve(string& s) {
    int n = s.size(), best = n;
    for (int k = 0; k <= n; k++) {
        int cost = 0;
        for (int i = 0; i < n; i++) {
            bool small = s[i] >= 'a';
            if (i < k && small) cost++;
            else if (i >= k && !small) cost++;
        }
        best = min(best, cost);
    }
    return best;
}
