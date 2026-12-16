static long long dcUpTo(long long x, int d) {
    long long total = 0;
    for (long long p = 1; p <= x; p *= 10) {
        long long left = x / (p * 10), cur = (x / p) % 10, right = x % p;
        if (d > 0) total += left * p; else if (left > 0) total += (left - 1) * p;
        if (d == 0 && left == 0) continue;
        if (cur > d) total += p; else if (cur == d) total += right + 1;
    }
    return total;
}

int solve(int d, int low, int high) {
    return (int)(dcUpTo(high, d) - dcUpTo((long long)low - 1, d));
}
