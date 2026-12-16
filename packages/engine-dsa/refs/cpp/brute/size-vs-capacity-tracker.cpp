vector<string> solve(vector<int>& nums) {
    int* store = nullptr;
    int cap = 0, size = 0;
    vector<string> lines;
    for (int x : nums) {
        if (size == cap) {
            int nc = cap == 0 ? 1 : cap * 2;
            int* bigger = new int[nc];
            for (int i = 0; i < size; i++) bigger[i] = store[i];
            delete[] store;
            store = bigger;
            cap = nc;
        }
        store[size] = x;
        size++;
        lines.push_back(to_string(size) + " " + to_string(cap));
    }
    delete[] store;
    return lines;
}
