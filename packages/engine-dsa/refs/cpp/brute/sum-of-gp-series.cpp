double solve(int a, int r, int n) {
    long long sum = 0;
    for (int k = 0; k < n; k++) {
        long long term = a;
        for (int j = 0; j < k; j++) term *= r;
        sum += term;
    }
    return (double)sum;
}
