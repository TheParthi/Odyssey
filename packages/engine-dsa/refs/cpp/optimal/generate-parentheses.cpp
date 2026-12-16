static void genParens(int n, const string& s, int open, int close, vector<string>& out) {
    if ((int)s.size() == 2 * n) { out.push_back(s); return; }
    if (open < n) genParens(n, s + "(", open + 1, close, out);
    if (close < open) genParens(n, s + ")", open, close + 1, out);
}

vector<string> solve(int n) {
    vector<string> out;
    genParens(n, "", 0, 0, out);
    return out;
}
