vector<int> solve(int n, vector<Op>& ops) {
    vector<char> on(n * n * n, 0);
    vector<int> count(n, 0);
    priority_queue<long long> heap;
    for (int x = 0; x < n; x++) heap.push(x);
    vector<int> answers;
    for (auto& o : ops) {
        if (o.op == "activate" || o.op == "deactivate") {
            int x = *o.a1, y = *o.a2, z = *o.a3;
            int at = (x * n + y) * n + z;
            char act = o.op == "activate" ? 1 : 0;
            if (on[at] == act) continue;
            on[at] = act;
            count[x] += act ? 1 : -1;
            heap.push((long long)count[x] * n + x);
        } else {
            while (heap.top() / n != count[heap.top() % n]) heap.pop();
            answers.push_back((int)(heap.top() % n));
        }
    }
    return answers;
}
