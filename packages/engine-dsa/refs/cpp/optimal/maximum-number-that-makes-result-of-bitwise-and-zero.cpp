int solve(int n) {
    long long p = 1;
    while (p * 2 <= n) p *= 2;
    return (int)(p - 1);
}
