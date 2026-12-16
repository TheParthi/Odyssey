long long solve(vector<int>& nums) {
    long long count = 0;
    int lastEven = -1;
    for (int i = 0; i < (int)nums.size(); i++) {
        if (nums[i] % 2 == 0) lastEven = i;
        count += lastEven + 1;
    }
    return count;
}
