bool solve(vector<int>& nums) {
    int n = nums.size();
    vector<long long> pre(n + 1, 0);
    for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + nums[i];
    for (int j = 3; j < n - 3; j++) {
        unordered_set<long long> seen;
        for (int i = 1; i < j - 1; i++) if (pre[i] == pre[j] - pre[i + 1]) seen.insert(pre[i]);
        for (int k = j + 2; k < n - 1; k++) {
            long long c = pre[k] - pre[j + 1];
            if (c == pre[n] - pre[k + 1] && seen.count(c)) return true;
        }
    }
    return false;
}
