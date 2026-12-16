static long long powerCapped(long long base, int exp, long long cap) {
    long long p = 1;
    for (int e = 0; e < exp; e++) {
        p *= base;
        if (p > cap) return cap + 1;
    }
    return p;
}

int solve(int N, int M) {
    for (int i = 1; i <= M; i++) {
        long long p = powerCapped(i, N, M);
        if (p == M) return i;
        if (p > M) break;
    }
    return -1;
}
