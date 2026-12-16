vector<int> solve(vector<int>& heights) {
    vector<int> out;
    int tallest = 0;
    for (int i = (int)heights.size() - 1; i >= 0; i--)
        if (heights[i] > tallest) { out.push_back(i); tallest = heights[i]; }
    reverse(out.begin(), out.end());
    return out;
}
