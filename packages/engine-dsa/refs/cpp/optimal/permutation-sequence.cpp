string solve(int n, int k) {
    vector<int> digits;
    long long fact = 1;
    for (int d = 1; d <= n; d++) { digits.push_back(d); fact *= d; }
    long long rank = k - 1;
    string answer;
    while (!digits.empty()) {
        fact /= digits.size();
        int pick = rank / fact;
        rank %= fact;
        answer += to_string(digits[pick]);
        digits.erase(digits.begin() + pick);
    }
    return answer;
}
