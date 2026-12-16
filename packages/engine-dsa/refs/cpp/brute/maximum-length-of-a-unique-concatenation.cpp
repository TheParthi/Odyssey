int solve(vector<string>& arr) {
    int best = 0;
    int m = arr.size();
    for (int mask = 0; mask < (1 << m); mask++) {
        string s;
        for (int i = 0; i < m; i++) if ((mask >> i) & 1) s += arr[i];
        set<char> st(s.begin(), s.end());
        if (st.size() == s.size() && (int)s.size() > best) best = s.size();
    }
    return best;
}
