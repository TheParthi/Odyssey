vector<string> solve(string& s) {
    int count[26] = {0};
    for (char ch : s) count[ch - 'a']++;
    vector<string> out;
    for (int f = s.size(); f >= 1; f--)
        for (int c = 0; c < 26; c++)
            if (count[c] == f) out.push_back(string(1, char('a' + c)));
    return out;
}
