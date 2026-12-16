int solve(vector<int>& nums) {
    long long score = 0;
    int top = 0;
    for (int j = (int)nums.size() - 1; j >= 1; j--) {
        top = max(top, nums[j]);
        score += top;
    }
    return (int)score;
}
