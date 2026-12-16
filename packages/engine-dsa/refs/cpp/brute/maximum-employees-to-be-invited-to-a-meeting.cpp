int solve(vector<int>& favorite) {
    int n = favorite.size();
    vector<int> tail(n, 0);
    int bigCycle = 0;
    for (int s = 0; s < n; s++) {
        vector<int> seen = {s};
        int cur = favorite[s];
        while (find(seen.begin(), seen.end(), cur) == seen.end()) {
            seen.push_back(cur);
            cur = favorite[cur];
        }
        int start = find(seen.begin(), seen.end(), cur) - seen.begin();
        int loop = (int) seen.size() - start;
        if (loop > 2) bigCycle = max(bigCycle, loop);
        else tail[cur] = max(tail[cur], start);
    }
    int pairs = 0;
    for (int a = 0; a < n; a++) {
        if (favorite[favorite[a]] == a && a < favorite[a]) pairs += 2 + tail[a] + tail[favorite[a]];
    }
    return max(bigCycle, pairs);
}
