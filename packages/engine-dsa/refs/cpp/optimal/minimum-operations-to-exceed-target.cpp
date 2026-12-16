int solve(vector<int>& nums, int target) {
    priority_queue<long long, vector<long long>, greater<long long>> heap;
    for (int v : nums) heap.push(v);
    int ops = 0;
    while (heap.size() >= 2 && heap.top() < target) {
        long long x = heap.top(); heap.pop();
        long long y = heap.top(); heap.pop();
        heap.push(2 * x + y);
        ops++;
    }
    return heap.top() < target ? -1 : ops;
}
