int solve(vector<int>& heights) {
    long long prev2 = 0, prev1 = 0;
    for (size_t i = 1; i < heights.size(); i++) {
        long long one = prev1 + abs(heights[i] - heights[i - 1]);
        long long two = i > 1 ? prev2 + abs(heights[i] - heights[i - 2]) : LLONG_MAX;
        prev2 = prev1;
        prev1 = min(one, two);
    }
    return (int)prev1;
}
