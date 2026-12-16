int solve(vector<int>& nums) {
    int pieces = 1, g = 0;
    for (int x : nums) {
        int a = g, b = x;
        while (b != 0) { int r = a % b; a = b; b = r; }
        g = a;
        if (g == 1) { pieces++; g = x; }
    }
    return pieces;
}
