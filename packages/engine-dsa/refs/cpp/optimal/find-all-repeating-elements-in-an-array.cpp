vector<int> solve(vector<int>& nums) {
    unordered_map<int, int> freq;
    for (int x : nums) freq[x]++;
    vector<int> out;
    for (int x : nums) {
        if (freq[x] > 1) {
            out.push_back(x);
            freq[x] = 0;
        }
    }
    return out;
}
