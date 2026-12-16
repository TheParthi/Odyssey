int solve(vector<int>& nums) {
    vector<int> a = nums;
    sort(a.begin(), a.end());
    int n = a.size();
    long long best = 0;
    bool have = false;
    for (int k = 0; k <= 5; k++) {
        long long p = 1;
        for (int i = 0; i < k; i++) p *= a[i];
        for (int i = n - 1; i >= n - (5 - k); i--) p *= a[i];
        if (!have || p > best) {
            best = p;
            have = true;
        }
    }
    return (int) best;
}
