static string joinPattern(const vector<string>& p) {
    return p[0] + " " + p[1] + " " + p[2];
}

vector<string> solve(vector<string>& username, vector<int>& timestamp, vector<string>& website) {
    int n = (int)username.size();
    vector<int> order(n);
    for (int i = 0; i < n; i++) order[i] = i;
    stable_sort(order.begin(), order.end(), [&](int a, int b) { return timestamp[a] < timestamp[b]; });
    vector<string> users;
    map<string, int> idx;
    vector<vector<string>> byUser;
    for (int i : order) {
        if (!idx.count(username[i])) { idx[username[i]] = (int)byUser.size(); byUser.push_back({}); users.push_back(username[i]); }
        byUser[idx[username[i]]].push_back(website[i]);
    }
    vector<string> best;
    int bestScore = 0;
    for (auto& sites : byUser) {
        for (size_t a = 0; a < sites.size(); a++)
            for (size_t b = a + 1; b < sites.size(); b++)
                for (size_t c = b + 1; c < sites.size(); c++) {
                    vector<string> pattern = {sites[a], sites[b], sites[c]};
                    int s = 0;
                    for (auto& other : byUser) {
                        int step = 0;
                        for (auto& site : other) {
                            if (step < 3 && site == pattern[step]) step++;
                        }
                        if (step == 3) s++;
                    }
                    if (s > bestScore || (s == bestScore && joinPattern(pattern) < joinPattern(best))) {
                        best = pattern;
                        bestScore = s;
                    }
                }
    }
    return best;
}
