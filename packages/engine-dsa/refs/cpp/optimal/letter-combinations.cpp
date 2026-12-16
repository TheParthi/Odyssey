static void letterGo(const string& digits, int i, const string& word, vector<string>& out) {
    static const string keys[] = {"", "", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"};
    if (i == (int)digits.size()) { out.push_back(word); return; }
    for (char ch : keys[digits[i] - '0']) letterGo(digits, i + 1, word + ch, out);
}

vector<string> solve(string& digits) {
    vector<string> out;
    letterGo(digits, 0, "", out);
    return out;
}
