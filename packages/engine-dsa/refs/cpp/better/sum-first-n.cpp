int solve(int n) {
    long long sum = 0;
    for (int k = 1; k <= n; k++) sum += k;
    return (int)sum;
}
