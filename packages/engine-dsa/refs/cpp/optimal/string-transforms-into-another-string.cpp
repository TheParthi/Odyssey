bool solve(string& str1, string& str2) {
    if (str1 == str2) return true;
    unordered_map<char, char> to;
    for (size_t i = 0; i < str1.size(); i++) {
        char a = str1[i], b = str2[i];
        auto it = to.find(a);
        if (it != to.end() && it->second != b) return false;
        to[a] = b;
    }
    unordered_set<char> used(str2.begin(), str2.end());
    return used.size() < 26;
}
