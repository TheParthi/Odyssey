int solve(int n1, int n2) {
    long long big = max(n1, n2), small = min(n1, n2), m = big;
    while (m % small != 0) m += big;
    return (int)m;
}
