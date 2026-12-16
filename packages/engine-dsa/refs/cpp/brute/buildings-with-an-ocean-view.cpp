vector<int> solve(vector<int>& heights) {
    vector<int> out;
    for (int i = 0; i < (int)heights.size(); i++) {
        bool open = true;
        for (int j = i + 1; j < (int)heights.size(); j++) {
            if (heights[j] >= heights[i]) {
                open = false;
                break;
            }
        }
        if (open) out.push_back(i);
    }
    return out;
}
