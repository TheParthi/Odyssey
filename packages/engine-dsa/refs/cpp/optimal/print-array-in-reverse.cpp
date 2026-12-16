static void reverse_back(const vector<int>& nums, int i, vector<int>& out) {
    if (i < 0) return;
    out.push_back(nums[i]);
    reverse_back(nums, i - 1, out);
}

string solve(vector<int>& nums) {
    vector<int> out;
    reverse_back(nums, (int)nums.size() - 1, out);
    string s;
    for (size_t i = 0; i < out.size(); i++) {
        if (i > 0) s += ' ';
        s += to_string(out[i]);
    }
    return s;
}
