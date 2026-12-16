int solve(vector<int>& nums) {
    int best = 0;
    for (int i = 0; i < (int)nums.size(); i++) {
        for (int j = i + 1; j < (int)nums.size(); j++) {
            if (nums[i] > nums[j]) best = max(best, j - i + 1);
        }
    }
    return best;
}
