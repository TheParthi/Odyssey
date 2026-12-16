vector<int> solve(vector<int>& nums) {
    if (nums.size() <= 1) return nums;
    int pivot = nums.back();
    vector<int> less, same, more;
    for (int x : nums) {
        if (x < pivot) less.push_back(x);
        else if (x == pivot) same.push_back(x);
        else more.push_back(x);
    }
    vector<int> out = solve(less);
    out.insert(out.end(), same.begin(), same.end());
    vector<int> b = solve(more);
    out.insert(out.end(), b.begin(), b.end());
    return out;
}
