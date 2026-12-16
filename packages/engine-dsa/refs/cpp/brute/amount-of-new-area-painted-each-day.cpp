vector<int> solve(vector<vector<int>>& paint) {
    int width = 1;
    for (auto& seg : paint) width = max(width, seg[1]);
    vector<int> wall(width, 0);
    vector<int> result;
    for (auto& seg : paint) {
        int fresh = 0;
        for (int x = seg[0]; x < seg[1]; x++) {
            if (wall[x] == 0) { wall[x] = 1; fresh++; }
        }
        result.push_back(fresh);
    }
    return result;
}
