vector<vector<int>> solve(vector<int>& values) {
    int n = values.size(), head = 0;
    vector<int> next(n);
    for (int i = 0; i < n; i++) next[i] = (i + 1) % n;
    int slow = head, fast = head;
    while (next[fast] != head && next[next[fast]] != head) { slow = next[slow]; fast = next[next[fast]]; }
    if (next[next[fast]] == head) fast = next[fast];
    int second = next[slow];
    next[fast] = second;
    next[slow] = head;
    vector<int> first{values[head]}, rest{values[second]};
    for (int p = next[head]; p != head; p = next[p]) first.push_back(values[p]);
    for (int p = next[second]; p != second; p = next[p]) rest.push_back(values[p]);
    return {first, rest};
}
