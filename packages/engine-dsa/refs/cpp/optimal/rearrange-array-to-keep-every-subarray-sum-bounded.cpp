vector<int> solve(vector<int>& nums) {
    bool allZero = true;
    for (int x : nums) if (x != 0) allZero = false;
    if (allZero) return {};
    vector<int> pos, neg, out;
    for (int x : nums) (x >= 0 ? pos : neg).push_back(x);
    long long sum = 0;
    size_t p = 0, q = 0;
    while (out.size() < nums.size()) {
        if (sum <= 0) { sum += pos[p]; out.push_back(pos[p++]); }
        else { sum += neg[q]; out.push_back(neg[q++]); }
    }
    return out;
}
