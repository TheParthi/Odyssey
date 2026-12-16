class Solution {
    vector<pair<string, int>> log;
public:
    Solution() {
    }

    void tweet(string& a1, int a2) {
        log.push_back({a1, a2});
    }

    vector<int> count(string& a1, string& a2, int a3, int a4) {
        int size = a1 == "minute" ? 60 : a1 == "hour" ? 3600 : 86400;
        vector<int> counts;
        for (long long from = a3; from <= a4; from += size) {
            long long to = min(from + size - 1, (long long)a4);
            int c = 0;
            for (auto& [who, t] : log)
                if (who == a2 && t >= from && t <= to) c++;
            counts.push_back(c);
        }
        return counts;
    }
};
