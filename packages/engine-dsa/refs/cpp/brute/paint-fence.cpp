static long long paintFence(int i, int a, int b, int n, int k) {
    if (i == n) return 1;
    long long ways = 0;
    for (int c = 0; c < k; c++)
        if (c != a || c != b) ways += paintFence(i + 1, b, c, n, k);
    return ways;
}

int solve(int n, int k) {
    return (int)paintFence(0, -1, -2, n, k);
}
