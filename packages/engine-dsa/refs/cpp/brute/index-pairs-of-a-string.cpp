vector<vector<int>> solve(string& text, vector<string>& words) {
    vector<vector<int>> pairs;
    for (auto& w : words)
        for (size_t i = 0; i + w.size() <= text.size(); i++)
            if (text.substr(i, w.size()) == w) pairs.push_back({(int)i, (int)(i + w.size() - 1)});
    sort(pairs.begin(), pairs.end());
    return pairs;
}
