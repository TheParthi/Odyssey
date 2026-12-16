vector<string> solve(vector<string>& username, vector<int>& timestamp, vector<string>& website) {
    int n = username.size();
    vector<int> order(n);
    for (int i = 0; i < n; i++) order[i] = i;
    stable_sort(order.begin(), order.end(), [&](int a, int b) { return timestamp[a] < timestamp[b]; });
    map<string, vector<string>> byUser;
    for (int i : order) byUser[username[i]].push_back(website[i]);
    unordered_map<string, int> score;
    for (auto& [u, sites] : byUser) {
        unordered_set<string> mine;
        int m = sites.size();
        for (int a = 0; a < m; a++)
            for (int b = a + 1; b < m; b++)
                for (int c = b + 1; c < m; c++)
                    mine.insert(sites[a] + " " + sites[b] + " " + sites[c]);
        for (auto& key : mine) score[key]++;
    }
    string best;
    int bestScore = 0;
    for (auto& [key, s] : score)
        if (s > bestScore || (s == bestScore && key < best)) { best = key; bestScore = s; }
    vector<string> out;
    string cur;
    for (char ch : best) {
        if (ch == ' ') { out.push_back(cur); cur.clear(); }
        else cur += ch;
    }
    out.push_back(cur);
    return out;
}
