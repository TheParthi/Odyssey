int solve(int n) {
    vector<int> best(n + 1, 0);
    for (int i = 2; i <= n; i++) {
        best[i] = i;
        for (int j = 2; j < i; j++)
            if (i % j == 0) best[i] = min(best[i], best[j] + i / j);
    }
    return best[n];
}
