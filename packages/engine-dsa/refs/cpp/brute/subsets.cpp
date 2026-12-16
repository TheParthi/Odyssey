vector<int> solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> out;
    for (int mask = 0; mask < (1 << n); mask++) {
        int sum = 0;
        for (int k = 0; k < n; k++) if (mask & (1 << k)) sum += nums[k];
        out.push_back(sum);
    }
    sort(out.begin(), out.end());
    return out;
}
