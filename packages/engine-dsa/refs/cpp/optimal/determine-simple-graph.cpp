bool solve(vector<int>& degrees) {
    vector<long long> d(degrees.begin(), degrees.end());
    sort(d.rbegin(), d.rend());
    int n = d.size();
    vector<long long> pre(n + 1, 0);
    for (int k = 0; k < n; k++) pre[k + 1] = pre[k] + d[k];
    if (pre[n] % 2 == 1) return false;
    int j = n;
    for (long long k = 1; k <= n; k++) {
        while (j > 0 && d[j - 1] < k) j--;
        long long rhs = k * (k - 1) + k * max(0LL, (long long)j - k) + pre[n] - pre[max((long long)j, k)];
        if (pre[k] > rhs) return false;
    }
    return true;
}
