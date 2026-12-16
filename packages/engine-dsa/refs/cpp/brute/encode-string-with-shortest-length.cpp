static string repeatESB(const string& s, int r) { string o; for (int i = 0; i < r; i++) o += s; return o; }

static string encESB(const string& t) {
    if (t.empty()) return "";
    string best = t.substr(0, 1) + encESB(t.substr(1));
    int L = t.size();
    for (int p = 1; p * 2 <= L; p++) {
        for (int r = 2; r * p <= L; r++) {
            if (t.substr(0, r * p) != repeatESB(t.substr(0, p), r)) break;
            string block = to_string(r) + "[" + encESB(t.substr(0, p)) + "]";
            if ((int)block.size() < r * p) {
                string c = block + encESB(t.substr(r * p));
                if (c.size() < best.size() || (c.size() == best.size() && c < best)) best = c;
            }
        }
    }
    return best;
}

string solve(string s) { return encESB(s); }
