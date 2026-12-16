static string waShorten(const string& w, int p) {
    string s = w.substr(0, p) + to_string((int)w.size() - p - 1) + w.back();
    return s.size() < w.size() ? s : w;
}

vector<string> solve(vector<string>& words) {
    vector<map<char, int>> kids;
    vector<int> count;
    map<string, int> roots;
    for (auto& w : words) {
        string key = to_string(w.size()) + w.back();
        int node;
        auto r = roots.find(key);
        if (r == roots.end()) { node = kids.size(); roots[key] = node; kids.push_back({}); count.push_back(0); }
        else node = r->second;
        for (char c : w) {
            auto it = kids[node].find(c);
            int nx;
            if (it == kids[node].end()) { nx = kids.size(); kids[node][c] = nx; kids.push_back({}); count.push_back(0); }
            else nx = it->second;
            node = nx;
            count[node]++;
        }
    }
    vector<string> out;
    for (auto& w : words) {
        int node = roots[to_string(w.size()) + w.back()];
        int k = 0;
        while (k == 0 || count[node] > 1) { node = kids[node][w[k]]; k++; }
        out.push_back(waShorten(w, k));
    }
    return out;
}
