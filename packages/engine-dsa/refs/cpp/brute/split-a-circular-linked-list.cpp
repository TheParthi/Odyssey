vector<vector<int>> solve(vector<int>& values) {
    int n = values.size();
    vector<int> next(n);
    for (int i = 0; i < n; i++) next[i] = (i + 1) % n;
    int head = 0, count = 1;
    for (int p = next[head]; p != head; p = next[p]) count++;
    int size = (count + 1) / 2;
    int end = head;
    for (int k = 1; k < size; k++) end = next[end];
    int second = next[end];
    int last = second;
    while (next[last] != head) last = next[last];
    next[end] = head;
    next[last] = second;
    vector<int> first{values[head]}, rest{values[second]};
    for (int p = next[head]; p != head; p = next[p]) first.push_back(values[p]);
    for (int p = next[second]; p != second; p = next[p]) rest.push_back(values[p]);
    return {first, rest};
}
