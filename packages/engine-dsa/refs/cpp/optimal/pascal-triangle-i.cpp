int solve(int r, int c) {
    int n = r - 1;
    int k = min(c - 1, r - c);
    long long res = 1;
    for (int i = 0; i < k; i++) res = res * (n - i) / (i + 1);
    return (int)res;
}
