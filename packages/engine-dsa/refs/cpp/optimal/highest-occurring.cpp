int solve(vector<int>& nums) {
    unordered_map<int, int> freq;
    for (int x : nums) freq[x]++;
    int best = 0, bestCount = 0;
    for (auto [x, c] : freq)
        if (c > bestCount || (c == bestCount && x < best)) { best = x; bestCount = c; }
    return best;
}
