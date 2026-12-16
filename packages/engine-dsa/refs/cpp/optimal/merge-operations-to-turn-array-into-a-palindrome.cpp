int solve(vector<int>& nums) {
    if (nums.empty()) return 0;
    int i = 0, j = (int)nums.size() - 1;
    long long left = nums[i], right = nums[j];
    int ops = 0;
    while (i < j) {
        if (left < right) {
            left += nums[++i];
            ops++;
        } else if (left > right) {
            right += nums[--j];
            ops++;
        } else {
            i++;
            j--;
            left = nums[i];
            right = nums[j];
        }
    }
    return ops;
}
