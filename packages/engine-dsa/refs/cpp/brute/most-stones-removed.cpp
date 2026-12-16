int solve(vector<vector<int>>& stones) {
    int n = stones.size();
    vector<bool> seen(n, false);
    int groups = 0;
    for (int s = 0; s < n; s++) {
        if (seen[s]) continue;
        groups++;
        seen[s] = true;
        vector<int> st{s};
        while (!st.empty()) {
            int i = st.back();
            st.pop_back();
            for (int j = 0; j < n; j++) {
                if (seen[j] || (stones[j][0] != stones[i][0] && stones[j][1] != stones[i][1])) continue;
                seen[j] = true;
                st.push_back(j);
            }
        }
    }
    return n - groups;
}
