class Solution {
    unordered_map<int, pair<string, int>> inside;
    vector<tuple<string, string, int>> trips;
public:
    Solution() {
    }

    void in_(int a1, string& a2, int a3) {
        inside[a1] = {a2, a3};
    }

    void out_(int a1, string& a2, int a3) {
        auto st = inside[a1];
        inside.erase(a1);
        trips.emplace_back(st.first, a2, a3 - st.second);
    }

    double avg(string& a1, string& a2) {
        long long total = 0, count = 0;
        for (auto& [from, to, time] : trips) {
            if (from == a1 && to == a2) {
                total += time;
                count++;
            }
        }
        return (double)total / count;
    }
};
