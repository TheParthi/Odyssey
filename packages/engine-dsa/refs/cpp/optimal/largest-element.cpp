int solve(vector<int>& nums) {
    int largest = nums[0];
    for (int i = 1; i < (int)nums.size(); i++) if (nums[i] > largest) largest = nums[i];
    return largest;
}
