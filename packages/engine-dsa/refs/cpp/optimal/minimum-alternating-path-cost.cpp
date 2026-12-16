long long solve(int m, int n) {
    long long steps = (long long)(m - 1) + (n - 1);
    if (steps == 0) return 1;
    if (steps == 1) return 1 + (long long)m * n;
    return -1;
}
