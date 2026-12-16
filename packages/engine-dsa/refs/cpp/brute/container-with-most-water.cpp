int solve(vector<int>& height) {
    int best = 0;
    for (int i = 0; i < (int)height.size(); i++) {
        for (int j = i + 1; j < (int)height.size(); j++) {
            int area = min(height[i], height[j]) * (j - i);
            if (area > best) best = area;
        }
    }
    return best;
}
