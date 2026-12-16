string solve(string& expr) {
    string s = expr;
    size_t close = s.find(')');
    while (close != string::npos) {
        size_t open = s.rfind('(', close);
        string inner = s.substr(open + 1, close - open - 1);
        if (open > 0 && s[open - 1] == '-') {
            for (char& ch : inner) {
                if (ch == '+') ch = '-';
                else if (ch == '-') ch = '+';
            }
        }
        s = s.substr(0, open) + inner + s.substr(close + 1);
        close = s.find(')');
    }
    return s;
}
