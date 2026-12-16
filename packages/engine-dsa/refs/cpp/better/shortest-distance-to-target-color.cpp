vector<int> solve(vector<int>& colors, vector<vector<int>>& queries) {
    vector<vector<int>> pos(4);
    for (int j = 0; j < (int) colors.size(); j++) {
        pos[colors[j]].push_back(j);
    }
    vector<int> ans;
    for (const vector<int>& query : queries) {
        int i = query[0];
        int c = query[1];
        const vector<int>& list = pos[c];
        int lo = 0;
        int hi = (int) list.size();
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            if (list[mid] < i) {
                lo = mid + 1;
            } else {
                hi = mid;
            }
        }
        int best = -1;
        if (lo < (int) list.size()) {
            best = list[lo] - i;
        }
        if (lo > 0 && (best == -1 || i - list[lo - 1] < best)) {
            best = i - list[lo - 1];
        }
        ans.push_back(best);
    }
    return ans;
}
