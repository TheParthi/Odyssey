vector<int> solve(vector<int>& nums) {
    unsigned int x = 0;
    for (int v : nums) x ^= (unsigned int)v;
    unsigned int low = x & (~x + 1u);
    int a = 0, b = 0;
    for (int v : nums) {
        if ((unsigned int)v & low) a ^= v;
        else b ^= v;
    }
    if (a < b) return {a, b};
    return {b, a};
}
