static void buildNo11(int n, const string& s, vector<string>& out) {
    if ((int)s.size() == n) { out.push_back(s); return; }
    buildNo11(n, s + "0", out);
    if (s.empty() || s.back() == '0') buildNo11(n, s + "1", out);
}

vector<string> solve(int n) {
    vector<string> out;
    buildNo11(n, "", out);
    return out;
}
