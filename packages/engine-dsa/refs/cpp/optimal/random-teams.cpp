vector<int> solve(int n, int m) {
    long long big = n - m + 1;
    long long high = big * (big - 1) / 2;
    long long q = n / m, r = n % m;
    long long low = r * (q + 1) * q / 2 + (m - r) * q * (q - 1) / 2;
    return {(int)low, (int)high};
}
