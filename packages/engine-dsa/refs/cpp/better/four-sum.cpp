vector<vector<int>> solve(vector<int>& nums, int target) {
    set<vector<int>> seen;
    vector<vector<int>> out;
    int n = nums.size();
    for (int a = 0; a < n; a++)
        for (int b = a + 1; b < n; b++) {
            unordered_set<long long> between;
            for (int d = b + 1; d < n; d++) {
                long long need = (long long)target - nums[a] - nums[b] - nums[d];
                if (between.count(need)) {
                    vector<int> quad{nums[a], nums[b], (int)need, nums[d]};
                    sort(quad.begin(), quad.end());
                    if (seen.insert(quad).second) out.push_back(quad);
                }
                between.insert(nums[d]);
            }
        }
    return out;
}
