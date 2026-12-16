vector<int> solve(vector<int>& pid, vector<int>& ppid, int kill) {
    unordered_map<int, vector<int>> kids;
    for (size_t i = 0; i < pid.size(); i++) kids[ppid[i]].push_back(pid[i]);
    vector<int> dead;
    queue<int> q;
    q.push(kill);
    while (!q.empty()) {
        int x = q.front(); q.pop();
        dead.push_back(x);
        auto it = kids.find(x);
        if (it != kids.end()) for (int c : it->second) q.push(c);
    }
    return dead;
}
