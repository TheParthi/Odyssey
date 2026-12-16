vector<int> solve(vector<Op>& ops) {
    int next = 1;
    priority_queue<int, vector<int>, greater<int>> heap;
    unordered_set<int> inHeap;
    vector<int> out;
    for (auto& o : ops) {
        if (o.op == "pop") {
            if (heap.empty()) out.push_back(next++);
            else { int x = heap.top(); heap.pop(); inHeap.erase(x); out.push_back(x); }
        } else {
            int num = *o.a1;
            if (num >= next || inHeap.count(num)) continue;
            inHeap.insert(num);
            heap.push(num);
        }
    }
    return out;
}
