static map<string, string> ssParent;
static map<string, vector<string>> ssGroups;

static string ssFind(string w) {
    while (ssParent[w] != w) w = ssParent[w];
    return w;
}

static void ssBuild(vector<string>& words, size_t i, vector<string>& pick, vector<string>& res) {
    if (i == words.size()) {
        string s;
        for (size_t k = 0; k < pick.size(); k++) { if (k) s += ' '; s += pick[k]; }
        res.push_back(s);
        return;
    }
    vector<string> options = ssParent.count(words[i]) ? ssGroups[ssFind(words[i])] : vector<string>{words[i]};
    for (auto& o : options) {
        pick.push_back(o);
        ssBuild(words, i + 1, pick, res);
        pick.pop_back();
    }
}

vector<string> solve(vector<vector<string>>& synonyms, string& text) {
    ssParent.clear();
    ssGroups.clear();
    for (auto& p : synonyms) { ssParent[p[0]] = p[0]; ssParent[p[1]] = p[1]; }
    for (auto& p : synonyms) { string a = ssFind(p[0]), b = ssFind(p[1]); ssParent[a] = b; }
    vector<string> keys;
    for (auto& kv : ssParent) keys.push_back(kv.first);
    for (auto& w : keys) ssGroups[ssFind(w)].push_back(w);
    for (auto& kv : ssGroups) sort(kv.second.begin(), kv.second.end());
    vector<string> words;
    string cur;
    for (char ch : text) {
        if (ch == ' ') { words.push_back(cur); cur.clear(); }
        else cur.push_back(ch);
    }
    words.push_back(cur);
    vector<string> res, pick;
    ssBuild(words, 0, pick, res);
    sort(res.begin(), res.end());
    return res;
}
