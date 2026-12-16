int solve(int n, int k) {
    if (n == 1) return k;
    long long same = k, diff = (long long)k * (k - 1);
    for (int i = 3; i <= n; i++) {
        long long ns = diff;
        long long nd = (same + diff) * (k - 1);
        same = ns;
        diff = nd;
    }
    return (int)(same + diff);
}
