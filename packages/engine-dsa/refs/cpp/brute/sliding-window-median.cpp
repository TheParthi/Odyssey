vector<int> solve(vector<int>& nums, int k) {
    vector<int> out;
    for (int i = 0; i + k <= (int)nums.size(); i++) {
        vector<int> w(nums.begin() + i, nums.begin() + i + k);
        sort(w.begin(), w.end());
        out.push_back(w[(k - 1) >> 1]);
    }
    return out;
}
