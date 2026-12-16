vector<vector<int>> solve(vector<Op>& ops) {
    struct Post { int user, id, time; };
    vector<Post> posts;
    map<int, set<int>> follows;
    vector<vector<int>> feeds;
    for (auto& o : ops) {
        int a = o.a1, b = o.a2;
        auto& f = follows[a];
        if (o.op == "post") {
            posts.push_back({a, b, (int)posts.size()});
        } else if (o.op == "follow") {
            f.insert(b);
        } else if (o.op == "unfollow") {
            f.erase(b);
        } else {
            vector<Post> mine;
            for (auto& p : posts) if (p.user == a || f.count(p.user)) mine.push_back(p);
            sort(mine.begin(), mine.end(), [](const Post& p, const Post& q) { return q.time < p.time; });
            vector<int> feed;
            for (size_t i = 0; i < mine.size() && i < 10; i++) feed.push_back(mine[i].id);
            feeds.push_back(feed);
        }
    }
    return feeds;
}
