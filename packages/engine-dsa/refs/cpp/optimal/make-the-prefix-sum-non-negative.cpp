int solve(vector<int>& nums) {
    priority_queue<int, vector<int>, greater<int>> heap;
    long long sum = 0;
    int moves = 0;
    for (int v : nums) {
        sum += v;
        if (v < 0) heap.push(v);
        if (sum < 0) { sum -= heap.top(); heap.pop(); moves++; }
    }
    return moves;
}
