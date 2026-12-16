static string printAll(const int* p, int n) {
    string out;
    for (const int* q = p; q < p + n; q++) {
        if (q > p) out += ' ';
        out += to_string(*q);
    }
    return out;
}

string solve(vector<int>& nums) {
    return printAll(nums.data(), nums.size());
}
