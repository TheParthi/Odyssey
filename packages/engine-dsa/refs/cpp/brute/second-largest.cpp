int solve(vector<int>& nums) {
    vector<int> sorted = nums;
    sort(sorted.begin(), sorted.end());
    int largest = sorted.back();
    for (int i = (int)sorted.size() - 2; i >= 0; i--) if (sorted[i] != largest) return sorted[i];
    return -1;
}
