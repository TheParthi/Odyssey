int solve(vector<int>& greed, vector<int>& cookies) {
    vector<int> g = greed;
    sort(g.begin(), g.end());
    vector<bool> used(cookies.size(), false);
    int fed = 0;
    for (int need : g) {
        int pick = -1;
        for (int k = 0; k < (int)cookies.size(); k++)
            if (!used[k] && cookies[k] >= need && (pick == -1 || cookies[k] < cookies[pick])) pick = k;
        if (pick != -1) { used[pick] = true; fed++; }
    }
    return fed;
}
