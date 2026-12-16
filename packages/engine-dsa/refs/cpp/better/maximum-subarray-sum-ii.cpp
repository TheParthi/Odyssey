long long solve(vector<int>& nums, int a, int b) {
    int n = nums.size();
    vector<long long> pre(n + 1, 0);
    for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + nums[i];
    long long best = LLONG_MIN;
    for (int j = a; j <= n; j++) {
        for (int s = max(0, j - b); s <= j - a; s++) {
            best = max(best, pre[j] - pre[s]);
        }
    }
    return best;
}
