int solve(int n) {
    if (n == 0) return 1;
    return (int)floor(log10((double)n)) + 1;
}
