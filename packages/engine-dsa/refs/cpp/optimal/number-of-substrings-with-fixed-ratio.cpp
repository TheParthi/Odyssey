int solve(string& s, int num1, int num2) {
    unordered_map<long long, int> seen;
    seen[0] = 1;
    long long sum = 0;
    int count = 0;
    for (char ch : s) {
        sum += ch == '0' ? num2 : -num1;
        count += seen[sum]++;
    }
    return count;
}
