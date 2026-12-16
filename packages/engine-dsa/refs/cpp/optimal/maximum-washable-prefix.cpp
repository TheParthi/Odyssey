int solve(vector<int>& plates) {
    vector<vector<int>> stacks;
    int head = 0;
    int last = 0;
    for (int i = 0; i < (int)plates.size(); i++) {
        int x = plates[i];
        if (x < last) return i;
        int lo = head, hi = stacks.size();
        while (lo < hi) {
            int mid = (lo + hi) >> 1;
            if (stacks[mid][0] < x) lo = mid + 1; else hi = mid;
        }
        if (lo == (int)stacks.size()) {
            stacks.push_back({x});
            continue;
        }
        if (stacks[lo].back() < x) {
            while (stacks[head].back() < x) {
                last = stacks[head].back();
                stacks[head].pop_back();
                if (stacks[head].empty()) head++;
            }
            lo = head;
        }
        stacks[lo].push_back(x);
    }
    return plates.size();
}
