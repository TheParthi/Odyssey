int solve(vector<int>& nums) {
    int count = 0;
    for (int i = 0; i < (int)nums.size(); i++) {
        for (int j = i; j < (int)nums.size(); j++) {
            if (nums[j] < nums[i]) break;
            count++;
        }
    }
    return count;
}
