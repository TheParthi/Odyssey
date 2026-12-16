vector<string> solve(string& digits) {
    static const string KEYS[10] = {"", "", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"};
    vector<string> out;
    int len = digits.size();
    long long total = 1;
    for (int i = 0; i < len; i++) total *= 4;
    for (long long code = 0; code < total; code++) {
        string word(len, '?');
        long long c = code;
        bool ok = true;
        for (int p = len - 1; p >= 0; p--) {
            const string& letters = KEYS[digits[p] - '0'];
            int idx = c % 4;
            if (idx < (int)letters.size()) word[p] = letters[idx];
            else ok = false;
            c /= 4;
        }
        if (ok) out.push_back(word);
    }
    return out;
}
