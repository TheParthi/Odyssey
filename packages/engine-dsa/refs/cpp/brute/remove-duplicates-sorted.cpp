vector<int> solve(vector<int>& nums) {
    vector<int> out;
    for (int x : nums)
        if (find(out.begin(), out.end(), x) == out.end()) out.push_back(x);
    return out;
}
