int solve(int n) {
    vector<int> cnt(n + 1, 0);
    for (int p = 2; p <= n; p++) if (cnt[p] == 0) for (int m = p; m <= n; m += p) cnt[m]++;
    int total = 0;
    for (int k = 1; k <= n; k++) if (cnt[k] == 2) total++;
    return total;
}
