vector<long long> solve(int n) {
    vector<long long> out;
    if (n == 0) out.push_back(1);
    for (int k = 1; k <= n; k++) {
        long long f = 1;
        for (int m = 2; m <= k; m++) f *= m;
        out.push_back(f);
    }
    return out;
}
