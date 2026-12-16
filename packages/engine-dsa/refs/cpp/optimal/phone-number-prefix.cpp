bool solve(vector<string>& numbers) {
    vector<map<char, int>> kids(1);
    vector<bool> end(1, false);
    for (auto& num : numbers) {
        int node = 0;
        for (char d : num) {
            if (end[node]) return false;
            auto it = kids[node].find(d);
            int nx;
            if (it == kids[node].end()) { nx = kids.size(); kids[node][d] = nx; kids.push_back({}); end.push_back(false); }
            else nx = it->second;
            node = nx;
        }
        if (!kids[node].empty()) return false;
        end[node] = true;
    }
    return true;
}
