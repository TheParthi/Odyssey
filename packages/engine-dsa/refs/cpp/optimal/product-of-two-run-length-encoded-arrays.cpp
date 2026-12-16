vector<vector<int>> solve(vector<vector<int>>& encoded1, vector<vector<int>>& encoded2) {
    vector<vector<int>> ans;
    size_t i = 0, j = 0;
    int left1 = encoded1[0][1], left2 = encoded2[0][1];
    while (i < encoded1.size()) {
        int take = min(left1, left2);
        int p = encoded1[i][0] * encoded2[j][0];
        if (!ans.empty() && ans.back()[0] == p) ans.back()[1] += take;
        else ans.push_back({p, take});
        left1 -= take;
        left2 -= take;
        if (left1 == 0) {
            i++;
            left1 = i < encoded1.size() ? encoded1[i][1] : 0;
        }
        if (left2 == 0) {
            j++;
            left2 = j < encoded2.size() ? encoded2[j][1] : 0;
        }
    }
    return ans;
}
