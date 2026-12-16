vector<string> solve(vector<int>& nums) {
    vector<string> lines;
    int size = 0, cap = 0;
    for (size_t k = 0; k < nums.size(); k++) {
        size++;
        if (size > cap) cap = cap == 0 ? 1 : cap * 2;
        lines.push_back(to_string(size) + " " + to_string(cap));
    }
    return lines;
}
