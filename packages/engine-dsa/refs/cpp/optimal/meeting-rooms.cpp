bool solve(vector<vector<int>>& intervals) {
    vector<vector<int>> s = intervals;
    sort(s.begin(), s.end());
    for (size_t i = 1; i < s.size(); i++) if (s[i][0] < s[i - 1][1]) return false;
    return true;
}
