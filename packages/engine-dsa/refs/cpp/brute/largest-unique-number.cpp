int solve(vector<int>& nums) {
    int best = -1;
    int n = nums.size();
    for (int i = 0; i < n; i++) {
        int count = 0;
        for (int j = 0; j < n; j++) {
            if (nums[j] == nums[i]) {
                count++;
            }
        }
        if (count == 1 && nums[i] > best) {
            best = nums[i];
        }
    }
    return best;
}
