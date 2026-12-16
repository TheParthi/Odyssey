vector<string> solve(string& s) {
    vector<pair<char, int>> pairs;
    for (char ch : s) {
        bool seen = false;
        for (auto& p : pairs) if (p.first == ch) { seen = true; break; }
        if (!seen) pairs.push_back({ch, (int)count(s.begin(), s.end(), ch)});
    }
    sort(pairs.begin(), pairs.end(), [](const pair<char, int>& x, const pair<char, int>& y) {
        return x.second != y.second ? x.second > y.second : x.first < y.first;
    });
    vector<string> out;
    for (auto& p : pairs) out.push_back(string(1, p.first));
    return out;
}
