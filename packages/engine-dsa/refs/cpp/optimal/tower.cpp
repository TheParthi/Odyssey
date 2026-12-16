int solve(vector<int>& nums) {
    vector<int> tops;
    for (int x : nums) {
        auto it = upper_bound(tops.begin(), tops.end(), x);
        if (it == tops.end()) tops.push_back(x); else *it = x;
    }
    return (int)tops.size();
}
