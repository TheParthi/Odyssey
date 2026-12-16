int solve(vector<int>& arr) {
    int n = arr.size();
    vector<long long> d(arr.begin(), arr.end());
    for (int len = 2; len <= n; len++) {
        for (int l = 0; l + len - 1 < n; l++) {
            int r = l + len - 1;
            d[l] = max(arr[l] - d[l + 1], arr[r] - d[l]);
        }
    }
    long long total = 0;
    for (int x : arr) total += x;
    return (int)((total + d[0]) / 2);
}
