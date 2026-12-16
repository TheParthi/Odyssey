static void combGo(const vector<int>& nums, int start, int remain, vector<int>& pick, vector<vector<int>>& out) {
    if (remain == 0) { out.push_back(pick); return; }
    for (int j = start; j < (int)nums.size() && nums[j] <= remain; j++) {
        pick.push_back(nums[j]);
        combGo(nums, j, remain - nums[j], pick, out);
        pick.pop_back();
    }
}

vector<vector<int>> solve(vector<int>& candidates, int target) {
    vector<int> nums = candidates;
    sort(nums.begin(), nums.end());
    vector<vector<int>> out;
    vector<int> pick;
    combGo(nums, 0, target, pick, out);
    return out;
}
