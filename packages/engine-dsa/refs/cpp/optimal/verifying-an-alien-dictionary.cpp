bool solve(vector<string>& words, string& order) {
    int rank[26] = {0};
    for (int i = 0; i < 26; i++) rank[order[i] - 'a'] = i;
    for (int w = 0; w + 1 < (int)words.size(); w++) {
        const string& a = words[w];
        const string& b = words[w + 1];
        size_t j = 0;
        while (j < a.size() && j < b.size() && a[j] == b[j]) j++;
        if (j == a.size()) continue;
        if (j == b.size()) return false;
        if (rank[a[j] - 'a'] > rank[b[j] - 'a']) return false;
    }
    return true;
}
