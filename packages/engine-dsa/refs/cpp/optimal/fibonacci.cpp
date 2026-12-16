int solve(int n) {
    long long a = 0, b = 1;
    for (int k = 0; k < n; k++) {
        long long t = a + b;
        a = b;
        b = t;
    }
    return (int)a;
}
