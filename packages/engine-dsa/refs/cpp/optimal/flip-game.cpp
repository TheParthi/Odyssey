vector<string> solve(string& s) {
    vector<string> res;
    for (size_t i = 0; i + 1 < s.size(); i++)
        if (s[i] == '+' && s[i + 1] == '+') res.push_back(s.substr(0, i) + "--" + s.substr(i + 2));
    return res;
}
