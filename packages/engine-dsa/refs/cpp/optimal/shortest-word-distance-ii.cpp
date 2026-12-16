struct WordDistance {
    unordered_map<string, vector<int>> pos;
    WordDistance(vector<string>& d) { for (int k = 0; k < (int)d.size(); k++) pos[d[k]].push_back(k); }
    int shortest(const string& w1, const string& w2) {
        auto& a = pos[w1]; auto& b = pos[w2];
        size_t i = 0, j = 0; int best = INT_MAX;
        while (i < a.size() && j < b.size()) {
            best = min(best, abs(a[i] - b[j]));
            if (a[i] < b[j]) i++; else j++;
        }
        return best;
    }
};

vector<int> solve(vector<string>& wordsDict, vector<vector<string>>& queries) {
    WordDistance wd(wordsDict);
    vector<int> out;
    for (auto& q : queries) out.push_back(wd.shortest(q[0], q[1]));
    return out;
}
