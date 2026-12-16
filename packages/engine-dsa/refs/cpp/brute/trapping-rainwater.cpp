int solve(vector<int>& height) {
    long long water = 0;
    int n = height.size();
    for (int i = 0; i < n; i++) {
        int left = 0;
        for (int j = 0; j <= i; j++) left = max(left, height[j]);
        int right = 0;
        for (int j = i; j < n; j++) right = max(right, height[j]);
        water += min(left, right) - height[i];
    }
    return (int)water;
}
