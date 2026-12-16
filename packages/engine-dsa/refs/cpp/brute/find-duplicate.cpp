int solve(vector<int>& nums) {
    vector<int> s = nums;
    sort(s.begin(), s.end());
    int i = 1;
    while (s[i] != s[i - 1]) i++;
    return s[i];
}
