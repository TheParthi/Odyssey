vector<vector<int>> solve(vector<Op>& ops) {
    unordered_map<int, vector<pair<int, int>>> tweets;
    unordered_map<int, set<int>> follows;
    vector<vector<int>> feeds;
    int time = 0;
    for (auto& o : ops) {
        int a = o.a1, b = o.a2;
        auto& mine = follows[a];
        if (o.op == "post") {
            tweets[a].push_back({time++, b});
        } else if (o.op == "follow") {
            mine.insert(b);
        } else if (o.op == "unfollow") {
            mine.erase(b);
        } else {
            priority_queue<array<int, 3>> heap;  // {time, user, index}, newest first
            vector<int> users = {a};
            users.insert(users.end(), mine.begin(), mine.end());
            for (int u : users) {
                auto it = tweets.find(u);
                if (it != tweets.end() && !it->second.empty()) {
                    int last = it->second.size() - 1;
                    heap.push({it->second[last].first, u, last});
                }
            }
            vector<int> feed;
            while (!heap.empty() && feed.size() < 10) {
                auto [t, u, k] = heap.top();
                heap.pop();
                auto& list = tweets[u];
                feed.push_back(list[k].second);
                if (k > 0) heap.push({list[k - 1].first, u, k - 1});
            }
            feeds.push_back(feed);
        }
    }
    return feeds;
}
