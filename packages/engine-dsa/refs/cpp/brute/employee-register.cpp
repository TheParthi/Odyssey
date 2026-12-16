class Solution {
    vector<vector<string>> rows;

    static string joinRow(const vector<string>& r) {
        string s;
        for (size_t i = 0; i < r.size(); i++) { if (i) s += ','; s += r[i]; }
        return s;
    }

public:
    Solution() {
    }

    string count() {
        return to_string(rows.size());
    }

    string addBack(string& a1, string& a2, string& a3, string& a4, int a5, string& a6) {
        rows.push_back({a1, a2, a3, a4, to_string(a5), a6});
        return "null";
    }

    string addFront(string& a1, string& a2, string& a3, string& a4, int a5, string& a6) {
        rows.insert(rows.begin(), vector<string>{a1, a2, a3, a4, to_string(a5), a6});
        return "null";
    }

    vector<string> printForward() {
        if (rows.empty()) return {"EMPTY"};
        vector<string> out;
        for (auto& r : rows) out.push_back(joinRow(r));
        return out;
    }

    vector<string> printReverse() {
        if (rows.empty()) return {"EMPTY"};
        vector<string> out;
        for (auto& r : rows) out.push_back(joinRow(r));
        reverse(out.begin(), out.end());
        return out;
    }

    string removeBack() {
        if (rows.empty()) return "UNDERFLOW";
        string id = rows.back()[0];
        rows.pop_back();
        return id;
    }

    string removeFront() {
        if (rows.empty()) return "UNDERFLOW";
        string id = rows.front()[0];
        rows.erase(rows.begin());
        return id;
    }
};
