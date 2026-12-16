vector<int> solve(vector<int>& nums, int target) {
    int first = -1, last = -1;
    for (int i = 0; i < (int)nums.size(); i++)
        if (nums[i] == target) {
            if (first == -1) first = i;
            last = i;
        }
    return {first, last};
}
