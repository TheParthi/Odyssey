vector<vector<string>> solve(vector<string>& products, string& searchWord) {
    vector<string> sorted(products);
    sort(sorted.begin(), sorted.end());
    vector<vector<string>> out;
    for (size_t p = 1; p <= searchWord.size(); p++) {
        string prefix = searchWord.substr(0, p);
        vector<string> row;
        for (auto& s : sorted) if (row.size() < 3 && s.size() >= p && s.compare(0, p, prefix) == 0) row.push_back(s);
        out.push_back(row);
    }
    return out;
}
