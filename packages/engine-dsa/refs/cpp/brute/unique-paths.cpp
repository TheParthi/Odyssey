static long long pathsRC(int r, int c) {
    if (r == 0 || c == 0) return 1;
    return pathsRC(r - 1, c) + pathsRC(r, c - 1);
}

int solve(int m, int n) {
    return (int)pathsRC(m - 1, n - 1);
}
