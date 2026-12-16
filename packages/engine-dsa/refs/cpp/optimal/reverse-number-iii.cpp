long long rev_num(long long m, long long acc) {
    if (m == 0) return acc;
    return rev_num(m / 10, acc * 10 + m % 10);
}

int solve(int n) {
    return (int)rev_num(n, 0);
}
