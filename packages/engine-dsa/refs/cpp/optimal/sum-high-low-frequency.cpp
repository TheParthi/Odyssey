int solve(vector<int>& nums) {
    unordered_map<int, int> freq;
    for (int x : nums) freq[x]++;
    int hi = INT_MIN, lo = INT_MAX;
    for (auto& [x, c] : freq) { hi = max(hi, c); lo = min(lo, c); }
    return hi + lo;
}
