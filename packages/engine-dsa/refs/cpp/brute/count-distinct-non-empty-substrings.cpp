int solve(string& s) {
    vector<string> list;
    for (size_t i = 0; i < s.size(); i++)
        for (size_t j = i + 1; j <= s.size(); j++) {
            string sub = s.substr(i, j - i);
            if (find(list.begin(), list.end(), sub) == list.end()) list.push_back(sub);
        }
    return list.size();
}
