string solve(vector<int>& nums) {
    int* vec = nullptr;
    size_t len = 0;
    for (int x : nums) {
        int* bigger = new int[len + 1];
        for (size_t k = 0; k < len; k++) bigger[k] = vec[k];
        bigger[len] = x;
        delete[] vec;
        vec = bigger;
        len++;
    }
    string out;
    for (size_t k = 0; k < len; k++) { if (k) out += " "; out += to_string(vec[k]); }
    delete[] vec;
    return out;
}
