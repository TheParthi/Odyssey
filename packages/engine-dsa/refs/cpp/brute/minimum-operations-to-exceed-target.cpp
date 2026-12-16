int solve(vector<int>& nums, int target) {
    vector<long long> a(nums.begin(), nums.end());
    int ops = 0;
    while (a.size() >= 2) {
        size_t m = 0;
        for (size_t j = 1; j < a.size(); j++) if (a[j] < a[m]) m = j;
        if (a[m] >= target) return ops;
        long long x = a[m];
        a.erase(a.begin() + m);
        m = 0;
        for (size_t j = 1; j < a.size(); j++) if (a[j] < a[m]) m = j;
        long long y = a[m];
        a.erase(a.begin() + m);
        a.push_back(2 * x + y);
        ops++;
    }
    if (a[0] >= target) return ops;
    return -1;
}
