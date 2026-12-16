string solve(vector<int>& nums) {
    int n = nums.size();
    const int MAX = 10;
    int block[MAX] = {0};
    int pos = 0;
    for (int i = 0; i < n; i++) { block[i] = nums[pos]; pos++; }
    string out;
    for (int i = 0; i < n; i++) out = i == 0 ? to_string(block[i]) : out + " " + to_string(block[i]);
    return out;
}
