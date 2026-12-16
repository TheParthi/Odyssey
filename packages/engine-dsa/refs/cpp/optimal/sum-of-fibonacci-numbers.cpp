int solve(int n) {
    long long a = 0, b = 1, total = 0;
    for (int i = 0; i <= n; i++) {
        total += a;
        long long next = a + b;
        a = b;
        b = next;
    }
    return (int)total;
}
