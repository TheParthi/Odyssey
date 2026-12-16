bool solve(vector<string>& sentence1, vector<string>& sentence2, vector<vector<string>>& similarPairs) {
    if (sentence1.size() != sentence2.size()) {
        return false;
    }
    for (size_t i = 0; i < sentence1.size(); i++) {
        const string& a = sentence1[i];
        const string& b = sentence2[i];
        bool ok = a == b;
        for (auto& p : similarPairs) {
            if ((p[0] == a && p[1] == b) || (p[0] == b && p[1] == a)) {
                ok = true;
            }
        }
        if (!ok) {
            return false;
        }
    }
    return true;
}
