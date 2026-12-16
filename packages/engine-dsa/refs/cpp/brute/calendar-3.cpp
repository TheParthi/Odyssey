class MyCalendarThree {
    vector<pair<int, int>> events;

public:
    int book(int start, int end) {
        events.push_back({start, end});
        int best = 0;
        for (auto& ev : events) {
            int p = ev.first;
            int cover = 0;
            for (auto& other : events)
                if (other.first <= p && p < other.second) cover++;
            best = max(best, cover);
        }
        return best;
    }
};

vector<int> solve(vector<vector<int>>& books) {
    MyCalendarThree cal;
    vector<int> out;
    for (auto& b : books) out.push_back(cal.book(b[0], b[1]));
    return out;
}
