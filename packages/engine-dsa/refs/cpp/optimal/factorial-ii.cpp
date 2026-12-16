long long solve(int n) {
    long long product = 1;
    for (int k = 2; k <= n; k++) product *= k;
    return product;
}
