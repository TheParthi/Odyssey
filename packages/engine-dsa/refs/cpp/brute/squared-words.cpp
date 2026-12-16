vector<vector<string>> solve(vector<string>& words) {
    vector<vector<string>> found;
    for (auto& top : words) {
        for (auto& left : words) {
            for (auto& right : words) {
                for (auto& bottom : words) {
                    set<string> four{top, left, right, bottom};
                    if (four.size() == 4 && top[0] == left[0] && top[3] == right[0]
                        && left[3] == bottom[0] && right[3] == bottom[3]) {
                        found.push_back({top, left, right, bottom});
                    }
                }
            }
        }
    }
    auto joined = [](const vector<string>& q) {
        return q[0] + " " + q[1] + " " + q[2] + " " + q[3];
    };
    sort(found.begin(), found.end(), [&](const vector<string>& p, const vector<string>& q) {
        return joined(p) < joined(q);
    });
    return found;
}
