int solve(string s, int k) {
    set<string> seen;
    seen.insert(s);
    vector<string> queue = {s};
    size_t head = 0;
    while (head < queue.size()) {
        string cur = queue[head];
        head++;
        for (int i = 0; i + k <= (int)cur.size(); i++) {
            string next = cur;
            for (int j = i; j < i + k; j++) next[j] = cur[j] == '0' ? '1' : '0';
            if (seen.find(next) == seen.end()) {
                seen.insert(next);
                queue.push_back(next);
            }
        }
    }
    return (int)(seen.size() % 1000000007);
}
