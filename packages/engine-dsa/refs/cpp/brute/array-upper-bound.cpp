int solve(vector<int>& nums, int target) {
    int last = -1;
    for (int i = 0; i < (int) nums.size(); i++) {
        if (nums[i] == target) {
            last = i;
        }
    }
    return last;
}
