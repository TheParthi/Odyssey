string solve(string& s) {
    int depth = 0;
    string out;
    for (char ch : s) {
        if (ch == '(') {
            if (depth > 0) out += ch;
            depth++;
        } else {
            depth--;
            if (depth > 0) out += ch;
        }
    }
    return out;
}
