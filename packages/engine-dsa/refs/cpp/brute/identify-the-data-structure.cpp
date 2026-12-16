string solve(vector<string>& operations, vector<int>& values) {
    vector<int> stk, que, pool;
    bool isStack = true, isQueue = true, isMaxPq = true;
    for (size_t i = 0; i < operations.size(); i++) {
        int x = values[i];
        if (operations[i] == "INSERT") {
            stk.push_back(x);
            que.push_back(x);
            pool.push_back(x);
            continue;
        }
        if (isStack) {
            if (stk.empty()) isStack = false;
            else { isStack = stk.back() == x; stk.pop_back(); }
        }
        if (isQueue) {
            if (que.empty()) isQueue = false;
            else { isQueue = que.front() == x; que.erase(que.begin()); }
        }
        if (isMaxPq) {
            int best = -1;
            for (int k = 0; k < (int)pool.size(); k++) {
                if (best == -1 || pool[k] > pool[best]) best = k;
            }
            if (best == -1) isMaxPq = false;
            else { isMaxPq = pool[best] == x; pool.erase(pool.begin() + best); }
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
