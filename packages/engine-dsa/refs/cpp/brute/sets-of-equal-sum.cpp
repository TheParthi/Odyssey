long long equalWays(int i, long long rem) {
    if (rem == 0) return 1;
    if (i == 0 || rem < 0) return 0;
    return (equalWays(i - 1, rem - i) + equalWays(i - 1, rem)) % 1000000007LL;
}

int solve(int n) {
    long long total = (long long) n * (n + 1) / 2;
    if (total % 2 != 0) return 0;
    return (int) equalWays(n - 1, total / 2);
}
