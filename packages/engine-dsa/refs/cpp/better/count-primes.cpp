int solve(int n) {
    int count = 0;
    for (int i = 2; i <= n; i++) {
        bool prime = true;
        for (long long j = 2; j * j <= i; j++) if (i % j == 0) { prime = false; break; }
        if (prime) count++;
    }
    return count;
}
