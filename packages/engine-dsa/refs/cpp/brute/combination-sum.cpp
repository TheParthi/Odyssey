static void comboGo(const vector<int>& nums, int target, size_t i, vector<int>& pick, vector<vector<int>>& out) {
    if (i == nums.size()) {
        long long sum = 0;
        for (int v : pick) sum += v;
        if (sum == target) out.push_back(pick);
        return;
    }
    for (int c = target / nums[i]; c >= 0; c--) {
        for (int t = 0; t < c; t++) pick.push_back(nums[i]);
        comboGo(nums, target, i + 1, pick, out);
        pick.resize(pick.size() - c);
    }
}

vector<vector<int>> solve(vector<int>& candidates, int target) {
    vector<int> nums = candidates, pick;
    sort(nums.begin(), nums.end());
    vector<vector<int>> out;
    comboGo(nums, target, 0, pick, out);
    return out;
}
