static string repeatESM(const string& s, int r) { string o; for (int i = 0; i < r; i++) o += s; return o; }

static string encESM(const string& t, unordered_map<string, string>& memo) {
    if (t.empty()) return "";
    auto it = memo.find(t);
    if (it != memo.end()) return it->second;
    string best = t.substr(0, 1) + encESM(t.substr(1), memo);
    int L = t.size();
    for (int p = 1; p * 2 <= L; p++) {
        for (int r = 2; r * p <= L; r++) {
            if (t.substr(0, r * p) != repeatESM(t.substr(0, p), r)) break;
            string block = to_string(r) + "[" + encESM(t.substr(0, p), memo) + "]";
            if ((int)block.size() < r * p) {
                string c = block + encESM(t.substr(r * p), memo);
                if (c.size() < best.size() || (c.size() == best.size() && c < best)) best = c;
            }
        }
    }
    memo[t] = best;
    return best;
}

string solve(string s) { unordered_map<string, string> memo; return encESM(s, memo); }
