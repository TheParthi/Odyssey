int solve(vector<int>& nums) {
    int top = *max_element(nums.begin(), nums.end());
    vector<long long> points(top + 1, 0);
    for (int x : nums) points[x] += x;
    long long prev = 0, cur = 0;
    for (int v = 1; v <= top; v++) {
        long long next = max(cur, prev + points[v]);
        prev = cur;
        cur = next;
    }
    return (int)cur;
}
