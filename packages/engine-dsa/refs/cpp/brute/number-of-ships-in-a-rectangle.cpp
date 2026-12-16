int solve(vector<vector<int>>& ships, vector<int>& topRight, vector<int>& bottomLeft) {
    int count = 0;
    for (int x = bottomLeft[0]; x <= topRight[0]; x++) {
        for (int y = bottomLeft[1]; y <= topRight[1]; y++) {
            bool has = false;
            for (auto& s : ships) if (s[0] == x && s[1] == y) { has = true; break; }
            if (has) count++;
        }
    }
    return count;
}
