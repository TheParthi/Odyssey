int solve(vector<int>& height) {
    int n = height.size();
    vector<int> leftMax(n, 0), rightMax(n, 0);
    for (int i = 0; i < n; i++) leftMax[i] = max(i > 0 ? leftMax[i - 1] : 0, height[i]);
    for (int i = n - 1; i >= 0; i--) rightMax[i] = max(i < n - 1 ? rightMax[i + 1] : 0, height[i]);
    long long water = 0;
    for (int i = 0; i < n; i++) water += min(leftMax[i], rightMax[i]) - height[i];
    return (int)water;
}
