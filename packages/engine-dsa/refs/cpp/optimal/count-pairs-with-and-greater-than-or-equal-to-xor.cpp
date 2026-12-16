int solve(vector<int>& nums) {
    vector<int> group(32, 0);
    int count = 0;
    for (int x : nums) {
        int top = 0;
        while ((x >> (top + 1)) > 0) top++;
        count += group[top];
        group[top]++;
    }
    return count;
}
