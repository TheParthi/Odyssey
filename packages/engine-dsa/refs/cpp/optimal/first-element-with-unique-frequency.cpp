int solve(vector<int>& nums) {
    unordered_map<int, int> freq, howMany;
    for (int x : nums) freq[x]++;
    for (auto& [v, f] : freq) howMany[f]++;
    for (int x : nums) if (howMany[freq[x]] == 1) return x;
    return -1;
}
