vector<int> solve(vector<int>& nums, int k) {
    vector<int> res;
    for (int i = 0; i + k <= (int) nums.size(); i++) {
        unordered_set<int> seen(nums.begin() + i, nums.begin() + i + k);
        int mex = 0;
        while (seen.count(mex)) mex++;
        res.push_back(mex);
    }
    return res;
}
