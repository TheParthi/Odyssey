vector<int> solve(vector<int>& nums) {
    int best = -1;
    int count = 0;
    for (size_t i = 0; i < nums.size(); i++) {
        for (size_t j = i + 1; j < nums.size(); j++) {
            int diff = abs(nums[i] - nums[j]);
            if (diff > best) {
                best = diff;
                count = 1;
            } else if (diff == best) {
                count++;
            }
        }
    }
    return {best, count};
}
