vector<int> solve(vector<int>& nums, int a, int b, int c) {
    vector<int> out;
    for (int x : nums) out.push_back(a * x * x + b * x + c);
    sort(out.begin(), out.end());
    return out;
}
