int solve(vector<int>& nums) {
    unsigned int ans = 0;
    for (int b = 0; b < 32; b++) {
        int cnt = 0;
        for (int v : nums) if ((v >> b) & 1) cnt++;
        if (cnt % 3 == 1) ans |= 1u << b;
    }
    return (int)ans;
}
