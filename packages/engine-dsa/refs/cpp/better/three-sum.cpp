vector<vector<int>> solve(vector<int>& nums) {
    set<vector<int>> seen;
    vector<vector<int>> out;
    int n = nums.size();
    for (int i = 0; i < n; i++) {
        unordered_set<long long> between;
        for (int j = i + 1; j < n; j++) {
            long long third = -(long long)nums[i] - nums[j];
            if (between.count(third)) {
                vector<int> tri = {nums[i], nums[j], (int)third};
                sort(tri.begin(), tri.end());
                if (seen.insert(tri).second) out.push_back(tri);
            }
            between.insert(nums[j]);
        }
    }
    return out;
}
