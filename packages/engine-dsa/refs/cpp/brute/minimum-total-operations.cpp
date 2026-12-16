int solve(vector<int>& nums) {
    vector<long long> a(nums.begin(), nums.end());
    int ops = 0;
    for (int j = (int)a.size() - 2; j >= 0; j--) {
        if (a[j] != a[j + 1]) {
            long long add = a[j + 1] - a[j];
            for (int p = 0; p <= j; p++) a[p] += add;
            ops++;
        }
    }
    return ops;
}
