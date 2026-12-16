vector<int> solve(vector<int>& nums) {
    if (nums.size() <= 1) return nums;
    size_t mid = nums.size() / 2;
    vector<int> l(nums.begin(), nums.begin() + mid), r(nums.begin() + mid, nums.end());
    vector<int> left = solve(l), right = solve(r), out;
    size_t i = 0, j = 0;
    while (i < left.size() && j < right.size()) out.push_back(left[i] <= right[j] ? left[i++] : right[j++]);
    out.insert(out.end(), left.begin() + i, left.end());
    out.insert(out.end(), right.begin() + j, right.end());
    return out;
}
