int solve(vector<int>& nums) {
    int count = 0;
    for (size_t i = 0; i < nums.size(); i++) {
        unordered_set<int> seen;
        for (size_t j = i; j < nums.size(); j++) {
            if (seen.count(nums[j])) break;
            seen.insert(nums[j]);
            count++;
        }
    }
    return count;
}
