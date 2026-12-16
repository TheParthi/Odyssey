long long fact(int n) {
    return n <= 1 ? 1 : n * fact(n - 1);
}

int solve(int n) {
    return (int)fact(n);
}
