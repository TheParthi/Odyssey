vector<int> solve(string& s) {
    vector<string> groups = {"aeiouAEIOU", "bcdfghjklmnpqrstvwxyzBCDFGHJKLMNPQRSTVWXYZ", "0123456789", " "};
    vector<int> counts(4, 0);
    for (char c : s) {
        for (size_t g = 0; g < groups.size(); g++) {
            if (groups[g].find(c) != string::npos) counts[g]++;
        }
    }
    return counts;
}
