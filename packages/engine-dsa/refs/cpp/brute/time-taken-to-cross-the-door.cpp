vector<int> solve(vector<int>& arrival, vector<int>& state) {
    int n = arrival.size();
    vector<int> ans(n, -1);
    int left = n, t = 0, last = 1;
    while (left > 0) {
        int pick = -1;
        for (int i = 0; i < n; i++) {
            if (ans[i] == -1 && arrival[i] <= t) {
                if (pick == -1 || (state[pick] != last && state[i] == last)) pick = i;
            }
        }
        if (pick == -1) {
            last = 1;
        } else {
            ans[pick] = t;
            last = state[pick];
            left--;
        }
        t++;
    }
    return ans;
}
