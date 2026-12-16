vector<string> solve(vector<string>& features, vector<string>& responses) {
    unordered_map<string, int> pop, pos;
    for (auto& f : features) pop[f] = 0;
    for (auto& r : responses) {
        unordered_set<string> seen;
        string w;
        stringstream ss(r);
        while (getline(ss, w, ' ')) seen.insert(w);
        for (auto& x : seen) { auto it = pop.find(x); if (it != pop.end()) it->second++; }
    }
    for (int i = 0; i < (int)features.size(); i++) pos[features[i]] = i;
    vector<string> out = features;
    stable_sort(out.begin(), out.end(), [&](const string& a, const string& b) {
        if (pop[a] != pop[b]) return pop[a] > pop[b];
        return pos[a] < pos[b];
    });
    return out;
}
