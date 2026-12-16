static long long power(long long base, int e = 2) {
    long long result = 1;
    for (int k = 0; k < e; k++) result *= base;
    return result;
}

int solve(int n, int exp) {
    if (exp == -1) return (int)power(n);
    return (int)power(n, exp);
}
