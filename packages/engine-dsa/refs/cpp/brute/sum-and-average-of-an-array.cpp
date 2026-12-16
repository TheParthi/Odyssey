Result solve(vector<int>& nums) {
    int sum = 0;
    for (size_t i = 0; i < nums.size(); i++) sum += nums[i];
    int again = 0;
    for (size_t j = 0; j < nums.size(); j++) again += nums[j];
    Result r;
    r.sum = sum;
    r.average = (double)again / (double)nums.size();
    return r;
}
