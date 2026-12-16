vector<optional<bool>> solve(vector<vector<string>>& ops) {
    vector<string> words;
    vector<optional<bool>> out;
    for (auto& o : ops) {
        const string& p = o[1];
        if (o[0] == "add") { words.push_back(p); out.push_back(nullopt); continue; }
        bool ok = false;
        for (size_t t = 0; t < words.size() && !ok; t++) {
            ok = words[t].size() == p.size();
            for (size_t j = 0; j < p.size() && ok; j++) ok = p[j] == '.' || p[j] == words[t][j];
        }
        out.push_back(ok);
    }
    return out;
}
