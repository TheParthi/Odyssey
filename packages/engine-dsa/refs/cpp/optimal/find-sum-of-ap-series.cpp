int solve(int n, int a, int d) {
    long long last = a + (long long)(n - 1) * d;
    return (int)(n * (a + last) / 2);
}
