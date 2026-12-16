int solve(int n) {
    long long total = 0;
    for (int i = 0; i <= n; i++) {
        long long a = 0, b = 1;
        for (int j = 0; j < i; j++) {
            long long next = a + b;
            a = b;
            b = next;
        }
        total += a;
    }
    return (int)total;
}
