vector<int> solve(vector<int>& nums) {
    vector<int> pos, neg, out;
    for (int x : nums) (x > 0 ? pos : neg).push_back(x);
    for (size_t i = 0; i < pos.size(); i++) {
        out.push_back(pos[i]);
        out.push_back(neg[i]);
    }
    return out;
}
