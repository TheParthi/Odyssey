int solve(vector<int>& nums, int k) {
    int best = -1;
    for (size_t i = 0; i < nums.size(); i++)
        for (size_t j = i + 1; j < nums.size(); j++) {
            int sum = nums[i] + nums[j];
            if (sum < k && sum > best) best = sum;
        }
    return best;
}
