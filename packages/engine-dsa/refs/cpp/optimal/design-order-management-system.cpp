class Solution {
    struct Group {
        list<int> order;
        unordered_map<int, list<int>::iterator> at;
    };
    unordered_map<int, pair<string, int>> byId;
    unordered_map<string, Group> byKey;

    static string keyOf(const string& type, int price) { return type + " " + to_string(price); }

    void place(int id, const string& key) {
        Group& g = byKey[key];
        if (g.at.count(id)) return;
        g.order.push_back(id);
        g.at[id] = prev(g.order.end());
    }

    void unplace(int id, const string& key) {
        Group& g = byKey[key];
        auto it = g.at.find(id);
        if (it == g.at.end()) return;
        g.order.erase(it->second);
        g.at.erase(it);
    }

public:
    Solution() {
    }
    void add(int a1, string& a2, int a3) {
        byId[a1] = {a2, a3};
        place(a1, keyOf(a2, a3));
    }
    vector<int> get(string& a1, int a2) {
        auto it = byKey.find(keyOf(a1, a2));
        if (it == byKey.end()) return {};
        return vector<int>(it->second.order.begin(), it->second.order.end());
    }
    void modify(int a1, int a2) {
        auto& e = byId[a1];
        unplace(a1, keyOf(e.first, e.second));
        e.second = a2;
        place(a1, keyOf(e.first, a2));
    }
    void cancel(int a1) {
        auto& e = byId[a1];
        unplace(a1, keyOf(e.first, e.second));
        byId.erase(a1);
    }
};
