class MyCalendarTwo {
    vector<pair<int, int>> events;

public:
    bool book(int start, int end) {
        for (size_t i = 0; i < events.size(); i++) {
            for (size_t j = i + 1; j < events.size(); j++) {
                int lo = max({events[i].first, events[j].first, start});
                int hi = min({events[i].second, events[j].second, end});
                if (lo < hi) return false;
            }
        }
        events.push_back({start, end});
        return true;
    }
};

vector<bool> solve(vector<vector<int>>& books) {
    MyCalendarTwo cal;
    vector<bool> out;
    for (auto& b : books) out.push_back(cal.book(b[0], b[1]));
    return out;
}
