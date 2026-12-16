string solve(vector<string>& operations, vector<int>& values) {
    vector<int> stk, que;
    priority_queue<int> heap;
    size_t head = 0;
    bool isStack = true, isQueue = true, isMaxPq = true;
    for (size_t i = 0; i < operations.size(); i++) {
        int x = values[i];
        if (operations[i] == "INSERT") { stk.push_back(x); que.push_back(x); heap.push(x); continue; }
        if (isStack) {
            if (stk.empty()) isStack = false;
            else { isStack = stk.back() == x; stk.pop_back(); }
        }
        if (isQueue) { isQueue = head < que.size() && que[head] == x; head++; }
        if (isMaxPq) {
            if (heap.empty()) isMaxPq = false;
            else { isMaxPq = heap.top() == x; heap.pop(); }
        }
    }
    vector<string> alive;
    if (isStack) alive.push_back("STACK");
    if (isQueue) alive.push_back("QUEUE");
    if (isMaxPq) alive.push_back("MAX_PRIORITY_QUEUE");
    if (alive.empty()) return "IMPOSSIBLE";
    if (alive.size() > 1) return "AMBIGUOUS";
    return alive[0];
}
