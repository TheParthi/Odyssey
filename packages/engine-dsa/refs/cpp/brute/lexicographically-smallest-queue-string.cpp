string solve(string& s, int k) {
    unordered_set<string> seen = {s};
    vector<string> queue = {s};
    string best = s;
    for (size_t i = 0; i < queue.size(); i++) {
        string cur = queue[i];
        if (cur < best) best = cur;
        for (int j = 0; j < k; j++) {
            string next = cur.substr(0, j) + cur.substr(j + 1) + cur[j];
            if (seen.count(next)) continue;
            seen.insert(next);
            queue.push_back(next);
        }
    }
    return best;
}
