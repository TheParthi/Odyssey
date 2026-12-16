double solve(vector<int>& nums) {
    double sum = 0;
    for (int x : nums) sum += x;
    return sum / nums.size();
}
