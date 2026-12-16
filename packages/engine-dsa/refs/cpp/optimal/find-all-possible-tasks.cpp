vector<string> solve(vector<string>& tasks, vector<vector<string>>& resources, vector<string>& available) {
    unordered_set<string> supply(available.begin(), available.end());
    unordered_map<string, int> waiting;
    unordered_map<string, vector<string>> users;
    queue<string> q;
    for (size_t i = 0; i < tasks.size(); i++) {
        int need = 0;
        for (const string& r : resources[i]) {
            if (supply.count(r)) continue;
            need++;
            users[r].push_back(tasks[i]);
        }
        waiting[tasks[i]] = need;
        if (need == 0) q.push(tasks[i]);
    }
    vector<string> done;
    while (!q.empty()) {
        string t = q.front(); q.pop();
        done.push_back(t);
        auto it = users.find(t);
        if (it == users.end()) continue;
        for (const string& u : it->second) {
            if (--waiting[u] == 0) q.push(u);
        }
    }
    return done;
}
