int solve(string& s) {
    vector<array<int, 10>> next(1);
    next[0].fill(0);
    vector<bool> counted(1, false);
    int answer = 0;
    int n = s.size();
    for (int i = 0; i < n; i++) {
        int cnt[10] = {0};
        int kinds = 0, top = 0, node = 0;
        for (int j = i; j < n; j++) {
            int d = s[j] - '0';
            if (cnt[d]++ == 0) kinds++;
            top = max(top, cnt[d]);
            if (next[node][d] == 0) {
                array<int, 10> fresh;
                fresh.fill(0);
                next.push_back(fresh);
                counted.push_back(false);
                next[node][d] = next.size() - 1;
            }
            node = next[node][d];
            if (!counted[node] && top * kinds == j - i + 1) {
                counted[node] = true;
                answer++;
            }
        }
    }
    return answer;
}
