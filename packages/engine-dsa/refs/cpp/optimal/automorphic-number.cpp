bool solve(int n) {
    long long sq = (long long)n * n, p = 1;
    for (int rest = n; rest > 0; rest /= 10) p *= 10;
    return sq % p == n;
}
