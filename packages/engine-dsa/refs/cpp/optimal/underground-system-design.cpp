class Solution {
    unordered_map<int, pair<string, int>> inside;
    unordered_map<string, pair<long long, long long>> routes;
public:
    Solution() {
    }

    void in_(int a1, string& a2, int a3) {
        inside[a1] = {a2, a3};
    }

    void out_(int a1, string& a2, int a3) {
        auto st = inside[a1];
        inside.erase(a1);
        auto& r = routes[st.first + "->" + a2];
        r.first += a3 - st.second;
        r.second++;
    }

    double avg(string& a1, string& a2) {
        auto& r = routes[a1 + "->" + a2];
        return (double)r.first / r.second;
    }
};
