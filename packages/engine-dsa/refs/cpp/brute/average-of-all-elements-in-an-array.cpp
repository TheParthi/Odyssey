double solve(vector<int>& nums) {
    int n = (int)nums.size();
    double avg = 0;
    for (int i = 0; i < n; i++) avg += (double)nums[i] / n;
    return avg;
}
