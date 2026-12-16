int solve(vector<int>& nums, vector<vector<int>>& queries) {
    vector<int> count(nums.size(), 0);
    for (auto& q : queries) {
        for (int p = q[0] - 1; p < q[1]; p++) count[p]++;
    }
    vector<int> values = nums;
    sort(values.begin(), values.end());
    sort(count.begin(), count.end());
    int total = 0;
    for (size_t i = 0; i < values.size(); i++) total += values[i] * count[i];
    return total;
}
