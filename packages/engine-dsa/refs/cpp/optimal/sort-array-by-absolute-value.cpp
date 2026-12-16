vector<int> solve(vector<int>& nums) {
    int count[201] = {};
    for (int x : nums) count[x + 100]++;
    vector<int> out;
    for (int v = 0; v <= 100; v++) {
        for (int c = 0; c < count[100 - v]; c++) out.push_back(-v);
        if (v == 0) continue;
        for (int c = 0; c < count[100 + v]; c++) out.push_back(v);
    }
    return out;
}
