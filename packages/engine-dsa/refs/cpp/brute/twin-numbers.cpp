int solve(vector<int>& nums) {
    int i = -1, count = 0;
    while (count != 2) {
        i++;
        count = 0;
        for (size_t j = 0; j < nums.size(); j++) if (nums[j] == nums[i]) count++;
    }
    return nums[i];
}
