static long long power(long long base, int e = 2) {
    long long result = 1, b = base;
    int left = e;
    while (left > 0) {
        if (left % 2 == 1) result *= b;
        b *= b;
        left /= 2;
    }
    return result;
}

int solve(int n, int exp) {
    if (exp == -1) return (int)power(n);
    return (int)power(n, exp);
}
