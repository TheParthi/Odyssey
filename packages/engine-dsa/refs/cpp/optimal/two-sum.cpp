vector<int> solve(vector<int>& nums, int target) {
    unordered_map<int, int> seen;
    for (int j = 0; j < (int)nums.size(); j++) {
        auto it = seen.find(target - nums[j]);
        if (it != seen.end()) return {it->second, j};
        if (!seen.count(nums[j])) seen[nums[j]] = j;
    }
    return {};
}
