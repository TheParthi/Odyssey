vector<vector<string>> solve(vector<string>& words) {
    unordered_map<char, vector<string>> byFirst;
    for (auto& w : words) byFirst[w[0]].push_back(w);
    vector<pair<string, vector<string>>> found;
    for (auto& top : words) {
        if (!byFirst.count(top[0])) continue;
        for (auto& left : byFirst[top[0]]) {
            if (left == top || !byFirst.count(top[3])) continue;
            for (auto& right : byFirst[top[3]]) {
                if (right == top || right == left || !byFirst.count(left[3])) continue;
                for (auto& bottom : byFirst[left[3]])
                    if (bottom != top && bottom != left && bottom != right && bottom[3] == right[3])
                        found.push_back({top + " " + left + " " + right + " " + bottom, {top, left, right, bottom}});
            }
        }
    }
    stable_sort(found.begin(), found.end(), [](auto& a, auto& b) { return a.first < b.first; });
    vector<vector<string>> out;
    for (auto& f : found) out.push_back(f.second);
    return out;
}
