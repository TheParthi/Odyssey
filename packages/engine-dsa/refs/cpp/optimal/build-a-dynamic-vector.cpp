string solve(vector<int>& nums) {
    int capacity = 1, size = 0;
    int* data = new int[capacity]();
    for (int x : nums) {
        if (size == capacity) {
            capacity *= 2;
            int* bigger = new int[capacity]();
            for (int k = 0; k < size; k++) bigger[k] = data[k];
            delete[] data;
            data = bigger;
        }
        data[size++] = x;
    }
    string out;
    for (int k = 0; k < size; k++) {
        if (k > 0) out += ' ';
        out += to_string(data[k]);
    }
    delete[] data;
    return out;
}
