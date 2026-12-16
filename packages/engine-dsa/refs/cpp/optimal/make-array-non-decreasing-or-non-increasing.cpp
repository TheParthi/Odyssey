static long long costOf(const vector<int>& a) {
    priority_queue<int> heap;
    long long ops = 0;
    for (int x : a) {
        heap.push(x);
        if (heap.top() > x) { ops += heap.top() - x; heap.pop(); heap.push(x); }
    }
    return ops;
}

int solve(vector<int>& nums) {
    vector<int> rev(nums.rbegin(), nums.rend());
    return (int)min(costOf(nums), costOf(rev));
}
