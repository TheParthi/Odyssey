class Solution {
    unordered_map<string, vector<int>> times;
public:
    Solution() {
    }

    void tweet(string& a1, int a2) {
        auto& list = times[a1];
        list.insert(lower_bound(list.begin(), list.end(), a2), a2);
    }

    vector<int> count(string& a1, string& a2, int a3, int a4) {
        int size = a1 == "minute" ? 60 : a1 == "hour" ? 3600 : 86400;
        vector<int> counts((a4 - a3) / size + 1, 0);
        auto it = times.find(a2);
        if (it == times.end()) return counts;
        auto& list = it->second;
        for (auto k = lower_bound(list.begin(), list.end(), a3); k != list.end() && *k <= a4; ++k) counts[(*k - a3) / size]++;
        return counts;
    }
};
