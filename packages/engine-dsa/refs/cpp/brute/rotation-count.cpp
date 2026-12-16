int solve(vector<int>& nums) {
    int at = 0;
    for (int i = 1; i < (int)nums.size(); i++) if (nums[i] < nums[at]) at = i;
    return at;
}
