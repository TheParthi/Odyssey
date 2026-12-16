vector<int> solve(int k, vector<int>& nums, vector<int>& adds) {
    vector<int> seen(nums), out;
    for (int x : adds) {
        seen.push_back(x);
        vector<int> sorted(seen);
        sort(sorted.begin(), sorted.end(), greater<int>());
        out.push_back(sorted[k - 1]);
    }
    return out;
}
