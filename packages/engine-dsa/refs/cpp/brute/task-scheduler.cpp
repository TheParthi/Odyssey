int solve(vector<string>& tasks, int n) {
    vector<string> keys;
    unordered_map<string, int> count, ready;
    for (auto& c : tasks) {
        if (!count.count(c)) keys.push_back(c);
        count[c]++;
    }
    int left = tasks.size(), time = 0;
    while (left > 0) {
        const string* pick = nullptr;
        for (auto& c : keys) {
            if (count[c] > 0 && ready[c] <= time) {
                if (!pick || count[c] > count[*pick]) pick = &c;
            }
        }
        if (pick) {
            count[*pick]--;
            ready[*pick] = time + n + 1;
            left--;
        }
        time++;
    }
    return time;
}
