string solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> memory(n + 2, 0);
    for (int i = 0; i < n; i++) memory[2 + i] = nums[i];
    int* p = memory.data() + 2;
    string line;
    for (int i = 0; i < n; i++) {
        line = line + to_string(*(p + i));
        if (i < n - 1) line = line + " ";
    }
    return line;
}
