static void gaGo(const string& word, size_t i, const string& cur, int count, vector<string>& res) {
    if (i == word.size()) { res.push_back(count > 0 ? cur + to_string(count) : cur); return; }
    gaGo(word, i + 1, cur, count + 1, res);
    gaGo(word, i + 1, cur + (count > 0 ? to_string(count) : string()) + word[i], 0, res);
}

vector<string> solve(string& word) {
    vector<string> res;
    gaGo(word, 0, "", 0, res);
    sort(res.begin(), res.end());
    return res;
}
