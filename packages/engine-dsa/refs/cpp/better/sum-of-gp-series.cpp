double solve(int a, int r, int n) {
    long long sum = 0;
    long long term = a;
    for (int k = 0; k < n; k++) {
        sum += term;
        term *= r;
    }
    return (double)sum;
}
