int solve(vector<int>& nums, int k) {
    long long best = LLONG_MAX;
    for (int i = 0; i + k <= (int)nums.size(); i++) {
        vector<int> w(nums.begin() + i, nums.begin() + i + k);
        sort(w.begin(), w.end());
        int med = w[(k - 1) >> 1];
        long long cost = 0;
        for (int j = 0; j < k; j++) cost += llabs((long long)w[j] - med);
        best = min(best, cost);
    }
    return (int)best;
}
