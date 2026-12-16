int solve(string& word) {
    const string weight = "11222333444555666777888999";
    int count = 0;
    for (int avg = 1; avg <= 9; avg++) {
        unordered_map<int, int> seen;
        seen[0] = 1;
        int sum = 0;
        for (char ch : word) {
            sum += (weight[ch - 'a'] - '0') - avg;
            count += seen[sum]++;
        }
    }
    return count;
}
