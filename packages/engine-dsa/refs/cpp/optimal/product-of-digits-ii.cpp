int product_digits(int n) {
    if (n < 10) return n;
    int d = n % 10;
    if (d == 0) return 0;
    return d * product_digits(n / 10);
}

int solve(int N) {
    return product_digits(N);
}
