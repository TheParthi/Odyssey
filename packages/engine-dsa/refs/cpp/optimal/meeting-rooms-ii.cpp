int solve(vector<vector<int>>& intervals) {
    int n = intervals.size();
    vector<int> st, en;
    for (auto& m : intervals) { st.push_back(m[0]); en.push_back(m[1]); }
    sort(st.begin(), st.end()); sort(en.begin(), en.end());
    int rooms = 0, best = 0, i = 0, j = 0;
    while (i < n) {
        if (st[i] < en[j]) { rooms++; best = max(best, rooms); i++; } else { rooms--; j++; }
    }
    return best;
}
