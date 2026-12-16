vector<int> solve(vector<int>& arrival, vector<int>& state) {
    int n = arrival.size();
    vector<int> ans(n, -1);
    vector<int> q[2];
    int head[2] = {0, 0};
    int t = 0, last = 1, i = 0;
    while (i < n || head[0] < (int)q[0].size() || head[1] < (int)q[1].size()) {
        while (i < n && arrival[i] <= t) { q[state[i]].push_back(i); i++; }
        bool w0 = head[0] < (int)q[0].size(), w1 = head[1] < (int)q[1].size();
        if (w0 && w1) ans[q[last][head[last]++]] = t;
        else if (w0 || w1) { last = w0 ? 0 : 1; ans[q[last][head[last]++]] = t; }
        else last = 1;
        t++;
    }
    return ans;
}
