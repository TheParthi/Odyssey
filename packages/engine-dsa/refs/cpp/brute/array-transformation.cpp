vector<int> solve(vector<int>& arr) {
    vector<int> cur = arr;
    while (true) {
        vector<int> next = cur;
        for (int i = 1; i + 1 < (int)cur.size(); i++) {
            if (cur[i] < cur[i - 1] && cur[i] < cur[i + 1]) next[i]++;
            else if (cur[i] > cur[i - 1] && cur[i] > cur[i + 1]) next[i]--;
        }
        if (next == cur) return cur;
        cur = next;
    }
}
