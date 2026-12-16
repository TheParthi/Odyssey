vector<int> solve(vector<int>& nums) {
    vector<int> out;
    for (int x : nums) {
        unordered_set<int> smaller;
        for (int y : nums) if (y < x) smaller.insert(y);
        out.push_back((int)smaller.size() + 1);
    }
    return out;
}
