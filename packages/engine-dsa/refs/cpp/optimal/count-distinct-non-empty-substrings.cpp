int solve(string& s) {
    vector<map<char, int>> kids(1);
    int count = 0;
    for (int i = 0; i < (int)s.size(); i++) {
        int node = 0;
        for (int j = i; j < (int)s.size(); j++) {
            auto it = kids[node].find(s[j]);
            int nx;
            if (it == kids[node].end()) { nx = kids.size(); kids[node][s[j]] = nx; kids.push_back({}); count++; }
            else nx = it->second;
            node = nx;
        }
    }
    return count;
}
