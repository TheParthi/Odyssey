int solve(vector<int>& heights, int drinks, int ropes) {
    priority_queue<int, vector<int>, greater<int>> heap;
    long long spent = 0;
    for (int i = 0; i + 1 < (int)heights.size(); i++) {
        int climb = heights[i + 1] - heights[i];
        if (climb <= 0) continue;
        heap.push(climb);
        if ((int)heap.size() > ropes) { spent += heap.top(); heap.pop(); }
        if (spent > drinks) return i;
    }
    return heights.size() - 1;
}
