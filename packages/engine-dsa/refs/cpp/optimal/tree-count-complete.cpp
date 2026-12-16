static int countNodes(long long i, long long n) {
    if (i >= n) return 0;
    int lh = 0;
    for (long long j = i; j < n; j = 2 * j + 1) lh++;
    int rh = 0;
    for (long long j = i; j < n; j = 2 * j + 2) rh++;
    if (lh == rh) return (1 << lh) - 1;
    return 1 + countNodes(2 * i + 1, n) + countNodes(2 * i + 2, n);
}

int solve(vector<int>& tree) {
    return countNodes(0, (long long)tree.size());
}
