int bestFrom(vector<int>& nums, vector<int>& vals, size_t i, int lastTaken) {
    if (i == vals.size()) return 0;
    int v = vals[i];
    int skip = bestFrom(nums, vals, i + 1, lastTaken);
    if (lastTaken == v - 1) return skip;
    int gain = (int)count(nums.begin(), nums.end(), v) * v;
    int take = gain + bestFrom(nums, vals, i + 1, v);
    return max(skip, take);
}

int solve(vector<int>& nums) {
    set<int> distinct(nums.begin(), nums.end());
    vector<int> vals(distinct.begin(), distinct.end());
    return bestFrom(nums, vals, 0, -1);
}
