vector<vector<int>> solve(vector<int>& nums, int lower, int upper) {
    vector<vector<int>> out;
    long long prev = (long long)lower - 1;
    for (int i = 0; i <= (int)nums.size(); i++) {
        long long cur = i < (int)nums.size() ? nums[i] : (long long)upper + 1;
        if (cur - prev >= 2) out.push_back({(int)(prev + 1), (int)(cur - 1)});
        prev = cur;
    }
    return out;
}
