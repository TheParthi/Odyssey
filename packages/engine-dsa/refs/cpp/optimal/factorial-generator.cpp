vector<long long> solve(int n) {
    vector<long long> out;
    long long f = 1;
    if (n == 0) out.push_back(f);
    for (int k = 1; k <= n; k++) {
        f *= k;
        out.push_back(f);
    }
    return out;
}
