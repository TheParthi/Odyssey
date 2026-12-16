vector<int> solve(vector<int>& nums) {
    unordered_set<int> seen;
    vector<int> twice;
    for (int x : nums) {
        if (seen.count(x)) twice.push_back(x);
        else seen.insert(x);
    }
    return twice;
}
