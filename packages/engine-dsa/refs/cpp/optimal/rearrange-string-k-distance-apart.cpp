string solve(string& s, int k) {
    int cnt[26] = {0};
    for (char ch : s) cnt[ch - 'a']++;
    priority_queue<pair<int, int>> heap; // (count, -letter)
    for (int i = 0; i < 26; i++) if (cnt[i] > 0) heap.push({cnt[i], -i});
    deque<int> wait;
    string out;
    while (!heap.empty()) {
        int x = -heap.top().second; heap.pop();
        out += (char)('a' + x);
        cnt[x]--;
        wait.push_back(x);
        if ((int)wait.size() >= k) {
            int back = wait.front(); wait.pop_front();
            if (cnt[back] > 0) heap.push({cnt[back], -back});
        }
    }
    return out.size() == s.size() ? out : "";
}
