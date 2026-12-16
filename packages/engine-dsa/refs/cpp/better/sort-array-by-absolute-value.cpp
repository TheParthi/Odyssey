vector<int> solve(vector<int>& nums) {
    vector<int> out(nums);
    sort(out.begin(), out.end(), [](int x, int y) { return abs(x) != abs(y) ? abs(x) < abs(y) : x < y; });
    return out;
}
