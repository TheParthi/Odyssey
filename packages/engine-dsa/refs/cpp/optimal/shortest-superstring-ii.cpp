static int ssOverlap(const string& a, const string& b) {
    string t = b + "#" + a;
    vector<int> pi(t.size(), 0);
    for (int i = 1; i < (int)t.size(); i++) {
        int j = pi[i - 1];
        while (j > 0 && t[i] != t[j]) j = pi[j - 1];
        if (t[i] == t[j]) j++;
        pi[i] = j;
    }
    return pi.back();
}

string solve(string s1, string s2) {
    if (s1.find(s2) != string::npos) return s1;
    if (s2.find(s1) != string::npos) return s2;
    string first = s1 + s2.substr(ssOverlap(s1, s2));
    string second = s2 + s1.substr(ssOverlap(s2, s1));
    if (first.size() != second.size()) return first.size() < second.size() ? first : second;
    return min(first, second);
}
