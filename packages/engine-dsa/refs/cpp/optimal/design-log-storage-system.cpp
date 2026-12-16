class Solution {
    map<string, vector<int>> logs;
    map<string, int> cut{{"Year", 4}, {"Month", 7}, {"Day", 10}, {"Hour", 13}, {"Minute", 16}, {"Second", 19}};
public:
    Solution() {
    }

    void put(int a1, string& a2) {
        logs[a2].push_back(a1);
    }

    vector<int> get(string& a1, string& a2, string& a3) {
        int len = cut[a3];
        string from = a1.substr(0, len) + string("0000:00:00:00:00:00").substr(len);
        string to = a2.substr(0, len) + string("9999:99:99:99:99:99").substr(len);
        vector<int> ids;
        for (auto it = logs.lower_bound(from); it != logs.end() && it->first <= to; ++it)
            for (int id : it->second) ids.push_back(id);
        sort(ids.begin(), ids.end());
        return ids;
    }
};
