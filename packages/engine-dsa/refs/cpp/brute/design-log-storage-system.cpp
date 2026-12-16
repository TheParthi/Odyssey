class Solution {
public:
    Solution() {}

    void put(int a1, string& a2) {
        entries.push_back({a1, parseTs(a2)});
    }

    vector<int> get(string& a1, string& a2, string& a3) {
        static const vector<string> fields = {"Year", "Month", "Day", "Hour", "Minute", "Second"};
        int g = 0;
        for (int i = 0; i < (int)fields.size(); i++) if (fields[i] == a3) g = i + 1;
        vector<int> s = parseTs(a1);
        vector<int> e = parseTs(a2);
        vector<int> ids;
        for (auto& en : entries) {
            bool lowOk = cmp(en.second, s, g) >= 0;
            bool highOk = cmp(en.second, e, g) <= 0;
            if (lowOk && highOk) ids.push_back(en.first);
        }
        sort(ids.begin(), ids.end());
        return ids;
    }

private:
    vector<pair<int, vector<int>>> entries;

    static vector<int> parseTs(const string& ts) {
        vector<int> out;
        int cur = 0;
        for (char ch : ts) {
            if (ch == ':') { out.push_back(cur); cur = 0; }
            else cur = cur * 10 + (ch - '0');
        }
        out.push_back(cur);
        return out;
    }

    static int cmp(const vector<int>& x, const vector<int>& y, int g) {
        for (int f = 0; f < g; f++) {
            if (x[f] != y[f]) return x[f] - y[f];
        }
        return 0;
    }
};
