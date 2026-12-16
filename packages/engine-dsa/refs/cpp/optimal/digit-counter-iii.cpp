int count_digits(int n) {
    if (n < 10) return 1;
    return 1 + count_digits(n / 10);
}

int solve(int N) {
    return count_digits(N);
}
