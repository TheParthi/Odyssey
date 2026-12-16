static char flipSGB(char d) { return d == '6' ? '9' : d == '9' ? '6' : d; }

static void buildSGB(int n, const string& cur, vector<string>& res) {
    if ((int)cur.size() == n) {
        string r;
        for (int i = (int)cur.size() - 1; i >= 0; i--) r.push_back(flipSGB(cur[i]));
        if (r == cur) res.push_back(cur);
        return;
    }
    string ds = cur.empty() && n > 1 ? "1689" : "01689";
    for (char d : ds) buildSGB(n, cur + d, res);
}

vector<string> solve(int n) {
    vector<string> res;
    buildSGB(n, "", res);
    return res;
}
