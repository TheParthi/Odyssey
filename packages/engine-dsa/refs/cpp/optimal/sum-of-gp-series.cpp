double solve(int a, int r, int n) {
    if (r == 1) return (double)a * n;
    long long power = 1, base = r;
    for (int e = n; e > 0; e /= 2) {
        if (e % 2 == 1) power *= base;
        base *= base;
    }
    return (double)(a * (power - 1) / (r - 1));
}
