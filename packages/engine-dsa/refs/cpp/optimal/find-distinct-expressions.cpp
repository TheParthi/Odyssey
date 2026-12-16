vector<int> solve(vector<int>& nums) {
    unordered_set<int> reach = {nums[0]};
    for (size_t i = 1; i < nums.size(); i++) {
        unordered_set<int> next;
        for (int v : reach) {
            next.insert(v + nums[i]);
            next.insert(v - nums[i]);
        }
        reach.swap(next);
    }
    vector<int> r(reach.begin(), reach.end());
    sort(r.begin(), r.end());
    return r;
}
