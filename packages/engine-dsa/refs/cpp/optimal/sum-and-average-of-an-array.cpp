Result solve(vector<int>& nums) {
    int sum = 0;
    for (int x : nums) sum += x;
    Result r;
    r.sum = sum;
    r.average = (double)sum / nums.size();
    return r;
}
